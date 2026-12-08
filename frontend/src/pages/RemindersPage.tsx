import { useCallback, useEffect, useState } from "react";
import {
  AlarmClock, Bell, BellRing, Calendar, Clock, Plus, Trash2,
} from "lucide-react";
import { remindersApi } from "../services/api";
import type { ReminderItem } from "../types";
import { useToast } from "../context/ToastContext";
import { EmptyState, Spinner } from "../components/ui/Primitives";
import { fmtDateTime, relativeTime } from "../utils/format";

const KINDS = [
  { key: "task",     label: "Task" },
  { key: "deadline", label: "Deadline" },
  { key: "meeting",  label: "Meeting" },
  { key: "custom",   label: "Custom" },
];

const KIND_META: Record<string, { icon: typeof Bell; iconBg: string; edge: string }> = {
  meeting:  { icon: Calendar,   iconBg: "bg-blue-500/20 text-blue-400",    edge: "border-l-blue-500" },
  deadline: { icon: AlarmClock, iconBg: "bg-red-500/20 text-red-400",      edge: "border-l-red-500" },
  task:     { icon: Bell,       iconBg: "bg-orange-500/20 text-orange-400", edge: "border-l-orange-500" },
  custom:   { icon: Bell,       iconBg: "bg-muted text-muted-foreground",    edge: "border-l-slate-500" },
};

export default function RemindersPage() {
  const { toast } = useToast();
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState("custom");
  const [when, setWhen] = useState("");
  const [saving, setSaving] = useState(false);
  const [showDueOnly, setShowDueOnly] = useState(false);

  const load = useCallback(
    (dueOnly = showDueOnly) => {
      remindersApi
        .list(dueOnly ? { upcoming: false, due: true } : {})
        .then(setReminders)
        .catch((e) => toast("error", e.message ?? "Failed to load reminders"))
        .finally(() => setLoading(false));
    },
    [showDueOnly, toast],
  );

  useEffect(() => {
    load();
    const interval = setInterval(() => load(), 60000);
    return () => clearInterval(interval);
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !when) return;
    setSaving(true);
    try {
      // `when` is a datetime-local string like "2026-12-10T09:30".
      // new Date(datetimeLocalString) already interprets the value in the
      // browser's local timezone (ECMAScript spec §21.4.3.2), so .toISOString()
      // produces the correct UTC equivalent with no manual offset arithmetic.
      // e.g. IST browser picks 09:30 → new Date("2026-12-10T09:30") = 04:00 UTC → "2026-12-10T04:00:00.000Z"
      const remind_at = new Date(when).toISOString();
      await remindersApi.create({
        title: title.trim(),
        message,
        kind,
        remind_at,
      });
      setTitle("");
      setMessage("");
      setWhen("");
      toast("success", "Reminder created");
      load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    await remindersApi.remove(id).catch(() => undefined);
    load();
    toast("info", "Reminder deleted");
  };

  const now = new Date();
  const due = reminders.filter((r) => new Date(r.remind_at) <= now && !r.delivered);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reminders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Task, deadline, meeting and custom reminders — delivered by the
            backend scheduler.
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showDueOnly}
            onChange={(e) => setShowDueOnly(e.target.checked)}
            className="h-4 w-4 accent-[hsl(var(--primary))]"
          />
          Due now only
        </label>
      </div>

      {due.length > 0 && (
        <div className="card flex items-start gap-3 border-red-200 bg-red-50/50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div>
            <p className="text-sm font-semibold text-destructive">
              {due.length} reminder{due.length === 1 ? "" : "s"} due now
            </p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {due.map((r) => (
                <li key={r.id}>
                  <strong>{r.title}</strong>
                  {r.message && ` — ${r.message}`}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <form onSubmit={create} className="card h-fit space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Plus className="h-4 w-4 text-primary" /> New reminder
          </h2>
          <input
            className="input"
            placeholder="What should I remind you about?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <textarea
            className="input min-h-16"
            placeholder="Optional details…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <select
            className="input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {KINDS.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
          <label className="text-xs font-medium">
            Remind at
            <input
              type="datetime-local"
              className="input mt-1"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? "Creating…" : "Create reminder"}
          </button>
          <p className="text-xs text-muted-foreground">
            The AI assistant can also create reminders from chat, e.g. “Remind me
            about my project tomorrow at 9am”.
          </p>
        </form>

        <div>
          {loading ? (
            <Spinner label="Loading reminders…" />
          ) : reminders.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-7 w-7" />}
              title="No reminders"
              description="Create a reminder, or ask the assistant to set one from your tasks and deadlines."
            />
          ) : (
            <ul className="space-y-2.5">
              {reminders.map((r) => {
                const upcoming = new Date(r.remind_at) > now;
                const meta = KIND_META[r.kind] ?? KIND_META.custom;
                const KindIcon = meta.icon;
                return (
                  <li key={r.id} className={`card flex items-start gap-3 p-4 border-l-4 ${meta.edge}`}>
                    <div className={`rounded-xl p-2 ${meta.iconBg}`}>
                      <KindIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.title}</p>
                      {r.message && (
                        <p className="mt-0.5 text-xs text-muted-foreground">{r.message}</p>
                      )}
                      <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                        upcoming ? "text-muted-foreground" : "font-semibold text-destructive"
                      }`}>
                        <Clock className="h-3 w-3" />
                        {fmtDateTime(r.remind_at)}
                        <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                          {relativeTime(r.remind_at)}
                        </span>
                      </p>
                    </div>
                    <span className="badge bg-muted text-muted-foreground text-[10px]">{r.kind}</span>
                    <button
                      className="btn-outline p-2 text-destructive"
                      onClick={() => remove(r.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
