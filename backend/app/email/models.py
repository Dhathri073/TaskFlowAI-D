"""SQLAlchemy model for email drafts."""

from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import Enum as SqlEnum
from sqlalchemy import String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for the email model."""


class EmailDraftStatus(str, Enum):
    """Lifecycle states supported by an email draft."""

    DRAFT = "draft"
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    SENT = "sent"
    REJECTED = "rejected"


def _utc_timestamp() -> str:
    """Return a UTC timestamp in the format used by the SQLite schema."""
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace(
        "+00:00", "Z"
    )


class EmailDraft(Base):
    """Maps an email draft to the existing ``email_drafts`` table."""

    __tablename__ = "email_drafts"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    recipients_json: Mapped[str] = mapped_column(Text, nullable=False)
    subject: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[EmailDraftStatus] = mapped_column(
        SqlEnum(
            EmailDraftStatus,
            name="email_draft_status",
            native_enum=False,
            create_constraint=False,
            values_callable=lambda statuses: [status.value for status in statuses],
        ),
        nullable=False,
        default=EmailDraftStatus.DRAFT,
    )
    created_at: Mapped[str] = mapped_column(
        String(32), nullable=False, default=_utc_timestamp
    )
    updated_at: Mapped[str] = mapped_column(
        String(32), nullable=False, default=_utc_timestamp, onupdate=_utc_timestamp
    )
    sent_at: Mapped[str | None] = mapped_column(String(32), nullable=True)
