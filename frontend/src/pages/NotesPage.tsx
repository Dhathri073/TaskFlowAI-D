import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckSquare, FileText, Lightbulb, Pencil, Plus, Save,
  Sparkles, Trash2, Upload, X, FileUp, Loader2,
} from "lucide-react";
import { notesApi, tasksApi } from "../services/api";
import type { NoteItem, SummaryResult } from "../types";
import { useToast } from "../context/ToastContext";
import { EmptyState, Spinner } from "../components/ui/Primitives";
import { fmtDate } from "../utils/format";

const ACCEPTED = ".txt,.md,.csv,.pdf,.docx";
const MAX_MB = 5;

export default function NotesPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<NoteItem | null>(null);
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [summarising, setSummarising] = useState(false);
  const [rawText, setRawText] = useState("");
  const [showRawInput, setShowRawInput] = useState(false);

  // Upload state
  const [uploadDragging, setUploadDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const load = useCallback(() => {
    notesApi
      .list()
      .then((ns) => {
        setNotes(ns);
        if (!selected && ns.length > 0) setSelected(ns[0]);
      })
      .catch((e) => toast("error", e.message ?? "Failed to load notes"))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(load, [load]);

  // ── Create text note ──────────────────────────────────────────
  const createNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    try {
      const note = await notesApi.create({ title: newTitle, content: newContent });
      setCreating(false);
      setNewTitle("");
      setNewContent("");
      setSelected(note);
      load();
      toast("success", "Note saved");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Save failed");
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      const updated = await notesApi.update(editing.id, {
        title: editing.title,
        content: editing.content,
      });
      setEditing(null);
      setSelected(updated);
      load();
      toast("success", "Note updated");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Update failed");
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm("Delete this note?")) return;
    await notesApi.remove(id).catch(() => undefined);
    if (selected?.id === id) setSelected(null);
    setSummary(null);
    load();
  };

  // ── Summarise ─────────────────────────────────────────────────
  const summarise = async () => {
    const text = showRawInput ? rawText : selected?.content;
    if (!text?.trim()) return;
    setSummarising(true);
    setSummary(null);
    try {
      const result = await notesApi.summarise(
        showRawInput ? { text } : { note_id: selected?.id },
      );
      setSummary(result);
      if (!showRawInput && selected) {
        setSelected({ ...selected, summary: result.summary, key_points: result.key_points });
      }
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Summarisation failed");
    } finally {
      setSummarising(false);
    }
  };

  const convertToTasks = async (items: string[]) => {
    for (const item of items) {
      await tasksApi
        .create({ title: item, category: "From notes", estimated_minutes: 45 })
        .catch(() => undefined);
    }
    toast("success", `${items.length} task(s) created from action items.`);
  };

  // ── File upload ───────────────────────────────────────────────
  const handleFile = async (file: File) => {
    if (file.size > MAX_MB * 1024 * 1024) {
      toast("error", `File exceeds the ${MAX_MB} MB limit.`);
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowed = ["txt", "md", "csv", "pdf", "docx"];
    if (!allowed.includes(ext)) {
      toast("error", `Unsupported file type .${ext}. Use: .txt .md .csv .pdf .docx`);
      return;
    }

    setUploadedFile(file);
    setUploading(true);
    setSummary(null);
    try {
      const result = await notesApi.uploadFile(file);
      setSummary(result);
      toast("success", `"${file.name}" uploaded and summarised — note saved.`);
      // Refresh sidebar so the new saved note appears
      load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Upload failed");
      setUploadedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset so the same file can be re-uploaded if needed
    e.target.value = "";
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setUploadDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste meeting notes or upload a file — the AI summarises and extracts action items.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Create text note
          </button>
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={onFileInput}
          />
          <button
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</>
              : <><Upload className="h-4 w-4" /> Upload a file</>
            }
          </button>
        </div>
      </div>

      {/* Create form */}
      {creating && (
        <form onSubmit={createNote} className="card space-y-3 p-5">
          <input
            className="input text-base font-semibold"
            placeholder="Note title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <textarea
            className="input min-h-48"
            placeholder="Paste content here…"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Save note</button>
            <button type="button" className="btn-outline" onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Sidebar */}
        <div className="card max-h-[72vh] overflow-y-auto p-3">
          {loading ? (
            <Spinner />
          ) : notes.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No notes yet"
              description="Create a note or upload a file to get started."
            />
          ) : (
            <ul className="space-y-1.5">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className={`group flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                    selected?.id === n.id ? "bg-primary/15 text-primary" : "hover:bg-accent"
                  }`}
                  onClick={() => { setSelected(n); setEditing(null); setSummary(null); setUploadedFile(null); }}
                >
                  <FileText className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(n.updated_at)}</p>
                  </div>
                  <button
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => { e.stopPropagation(); remove(n.id); }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Main content */}
        <div className="space-y-4">
          {/* ── Upload drop zone (shown when nothing is selected) ── */}
          {!selected && !uploading && (
            <div
              className={`card flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                uploadDragging
                  ? "border-primary/60 bg-primary/5"
                  : "border-border/40 hover:border-primary/40"
              }`}
              onDragOver={(e) => { e.preventDefault(); setUploadDragging(true); }}
              onDragLeave={() => setUploadDragging(false)}
              onDrop={onDrop}
            >
              <div className="rounded-2xl p-4"
                   style={{ background: "linear-gradient(135deg, rgba(194,65,12,0.3), rgba(249,115,22,0.3))" }}>
                <FileUp className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="font-semibold">Drop a file here to summarise it</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Supports .txt · .md · .csv · .pdf · .docx — up to {MAX_MB} MB
                </p>
              </div>
              <button
                className="btn-primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" /> Choose file
              </button>
            </div>
          )}

          {/* ── Upload in progress ── */}
          {uploading && (
            <div className="card flex flex-col items-center justify-center gap-3 p-10 text-center">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="font-medium">Reading and summarising "{uploadedFile?.name}"…</p>
              <p className="text-sm text-muted-foreground">This may take a few seconds for large files.</p>
            </div>
          )}

          {/* ── Note viewer / editor ── */}
          {selected && !uploading && (
            <div className="card p-5">
              {editing ? (
                <div className="space-y-3">
                  <input
                    className="input text-base font-semibold"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                  <textarea
                    className="input min-h-48"
                    value={editing.content}
                    onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <button className="btn-primary" onClick={saveEdit}>
                      <Save className="h-4 w-4" /> Save
                    </button>
                    <button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold">{selected.title}</h2>
                    <button className="btn-secondary p-2" onClick={() => setEditing({ ...selected })}>
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{selected.content}</p>
                </>
              )}
            </div>
          )}

          {/* ── Upload result drop-zone (shown after a successful upload with no note selected) ── */}
          {!selected && !uploading && uploadedFile && summary && (
            <div className="card flex items-center gap-3 border-l-4 border-l-primary p-4 text-sm">
              <FileText className="h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{uploadedFile.name}</p>
                <p className="text-xs text-muted-foreground">Summarised and saved as a note — select it in the sidebar.</p>
              </div>
              <button className="btn-outline p-1.5" onClick={() => { setUploadedFile(null); setSummary(null); }}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ── AI Analysis panel ── */}
          {(selected || uploadedFile) && !uploading && (
            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-primary" /> AI Analysis
              </h3>

              {/* Upload shortcut inside the AI panel */}
              <div className="mb-4 flex flex-wrap gap-2">
                <button className="btn-primary" onClick={summarise} disabled={summarising || (!selected && !rawText)}>
                  {summarising ? <><Loader2 className="h-4 w-4 animate-spin" /> Analysing…</> : "Summarise"}
                </button>
                <button className="btn-secondary" onClick={() => setShowRawInput((s) => !s)}>
                  {showRawInput ? "Use selected note" : "Paste custom text"}
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  title="Upload a new file"
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading…" : "Upload file"}
                </button>
              </div>

              {showRawInput && (
                <textarea
                  className="input mt-1 mb-4 min-h-32"
                  placeholder="Paste raw notes to summarise…"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              )}

              {/* Summary results */}
              {summary && (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Summary
                    </p>
                    <p className="mt-2 text-sm leading-relaxed">{summary.summary}</p>
                  </div>

                  {summary.key_points.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Key points
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {summary.key_points.map((kp, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                            {kp}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.action_items.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Action items
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {summary.action_items.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            {item}
                          </li>
                        ))}
                      </ul>
                      <button
                        className="btn-secondary mt-3 text-xs"
                        onClick={() => convertToTasks(summary.action_items)}
                      >
                        <Plus className="h-3.5 w-3.5" /> Convert all to tasks
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Empty state when nothing at all */}
          {!selected && !uploadedFile && !uploading && !creating && (
            <EmptyState
              icon={<FileText className="h-7 w-7" />}
              title="Select a note"
              description="Choose a note from the sidebar, or create a new one to summarise it with AI."
            />
          )}
        </div>
      </div>
    </div>
  );
}
