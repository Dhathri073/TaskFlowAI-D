"""Notes endpoints with AI summarisation."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, log_activity
from app.database.database import get_db
from app.models import Note, User
from app.schemas.schemas import NoteIn, NoteOut, NoteUpdate, SummaryOut
from app.services import note_service, task_service

router = APIRouter(prefix="/api/notes", tags=["notes"])

# Maximum upload size: 5 MB
_MAX_BYTES = 5 * 1024 * 1024

# Supported MIME types → extraction strategy
_SUPPORTED = {
    "text/plain",
    "text/markdown",
    "text/csv",
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
}


def _extract_text(filename: str, content: bytes, content_type: str) -> str:
    """Extract plain text from an uploaded file.

    Raises ValueError with a user-readable message on failure.
    """
    ct = (content_type or "").split(";")[0].strip().lower()
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    # Plain text / markdown / csv
    if ct.startswith("text/") or ext in ("txt", "md", "csv", "log"):
        for enc in ("utf-8", "latin-1", "cp1252"):
            try:
                return content.decode(enc)
            except UnicodeDecodeError:
                continue
        raise ValueError("Could not decode the text file — only UTF-8 and Latin-1 are supported.")

    # PDF
    if ct == "application/pdf" or ext == "pdf":
        try:
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content))
            pages = [p.extract_text() or "" for p in reader.pages]
            text = "\n\n".join(p for p in pages if p.strip())
            if not text.strip():
                raise ValueError("The PDF appears to contain only images or scanned text — no selectable text was found.")
            return text
        except ImportError:
            raise ValueError("pypdf is not installed on the server.")
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(f"Could not read PDF: {exc}")

    # Word (.docx)
    if ct == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or ext == "docx":
        try:
            import io
            from docx import Document
            doc = Document(io.BytesIO(content))
            text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            if not text.strip():
                raise ValueError("The Word document appears to be empty.")
            return text
        except ImportError:
            raise ValueError("python-docx is not installed on the server.")
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(f"Could not read Word document: {exc}")

    raise ValueError(
        f"Unsupported file type '{ct or ext}'. "
        "Supported formats: .txt, .md, .csv, .pdf, .docx"
    )


class SummariseIn(BaseModel):
    note_id: int | None = None
    text: str | None = None


class ActionItemsIn(BaseModel):
    note_id: int | None = None
    text: str | None = None
    create_tasks: bool = False


def _get_note(db: Session, user: User, note_id: int) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.user_id == user.id))
    if not note:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    return note


@router.get("", response_model=list[NoteOut])
def list_notes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return list(db.scalars(select(Note).where(Note.user_id == user.id)
                           .order_by(Note.updated_at.desc())))


@router.post("", response_model=NoteOut, status_code=201)
def create_note(payload: NoteIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    note = Note(user_id=user.id, **payload.model_dump())
    db.add(note)
    db.commit()
    db.refresh(note)
    log_activity(db, user.id, "user", "create_note", note.title)
    return NoteOut.model_validate(note)


@router.get("/{note_id}", response_model=NoteOut)
def get_note(note_id: int, user: User = Depends(get_current_user),
             db: Session = Depends(get_db)):
    return NoteOut.model_validate(_get_note(db, user, note_id))


@router.put("/{note_id}", response_model=NoteOut)
def update_note(note_id: int, payload: NoteUpdate,
                user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = _get_note(db, user, note_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(note, key, value)
    note.summary = None
    note.key_points = None
    db.commit()
    db.refresh(note)
    return NoteOut.model_validate(note)


@router.delete("/{note_id}", status_code=204)
def delete_note(note_id: int, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    note = _get_note(db, user, note_id)
    db.delete(note)
    db.commit()
    return None


@router.post("/summarise", response_model=SummaryOut)
def summarise(payload: SummariseIn, user: User = Depends(get_current_user),
              db: Session = Depends(get_db)):
    if payload.note_id:
        note = _get_note(db, user, payload.note_id)
        text = note.content
    elif payload.text:
        text = payload.text
    else:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY,
                            "Provide note_id or text")
    result = note_service.summarise(text)
    if payload.note_id:
        note.summary = result["summary"]
        note.key_points = result["key_points"]
        db.commit()
        log_activity(db, user.id, "user", "summarise_note", f"id={payload.note_id}")
    return SummaryOut(
        summary=result["summary"],
        key_points=result["key_points"],
        action_items=result["action_items"],
        action_item_count=len(result["action_items"]),
    )


@router.post("/action-items")
def action_items(payload: ActionItemsIn, user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    if payload.note_id:
        note = _get_note(db, user, payload.note_id)
        text = note.content
    elif payload.text:
        text = payload.text
    else:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Provide note_id or text")
    items = note_service.extract_action_items(text)
    created = []
    if payload.create_tasks:
        for item in items:
            task = task_service.create_task(db, user.id, title=item[:280],
                                            category="From notes", estimated_minutes=45)
            created.append(task.id)
        log_activity(db, user.id, "user", "convert_action_items",
                     f"{len(created)} tasks created")
    return {"action_items": items, "created_task_ids": created}


@router.post("/upload", response_model=SummaryOut)
async def upload_and_summarise(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a file (.txt, .md, .csv, .pdf, .docx) and return an AI summary.

    The extracted text is also saved as a new Note so it appears in the
    sidebar and can be referenced later.  Max file size: 5 MB.
    """
    # Size guard — read the whole file into memory
    content = await file.read()
    if len(content) > _MAX_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"File exceeds the 5 MB limit ({len(content) // 1024} KB received).",
        )
    if len(content) == 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Uploaded file is empty.")

    # Extract text
    try:
        text = _extract_text(
            file.filename or "upload",
            content,
            file.content_type or "",
        )
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc))

    # Truncate to a reasonable summarisation window (first ~12 000 chars)
    text_for_summary = text[:12_000]

    # Summarise
    result = note_service.summarise(text_for_summary)

    # Persist as a Note so the user can find it later
    title = (file.filename or "Uploaded file").rsplit(".", 1)[0][:200]
    note = Note(
        user_id=user.id,
        title=title,
        content=text[:50_000],           # keep up to 50 K chars in the DB
        summary=result["summary"],
        key_points=result["key_points"],
    )
    db.add(note)
    db.commit()
    log_activity(db, user.id, "user", "upload_note", title)

    return SummaryOut(
        summary=result["summary"],
        key_points=result["key_points"],
        action_items=result["action_items"],
        action_item_count=len(result["action_items"]),
    )
