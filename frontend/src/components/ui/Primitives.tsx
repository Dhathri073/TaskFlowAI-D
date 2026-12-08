import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
}

export function EmptyState({
  icon, title, description, action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/40 py-16 px-6 text-center">
      {icon && (
        <div className="rounded-full p-4 text-primary"
             style={{ background: "linear-gradient(135deg, rgba(194,65,12,0.3), rgba(249,115,22,0.3))" }}>
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}

export function PageHeader({
  title, subtitle, actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const priorityColors: Record<string, string> = {
  high:   "bg-red-500/20 text-red-400",
  medium: "bg-amber-500/20 text-amber-400",
  low:    "bg-slate-500/20 text-slate-400",
};

const typeColors: Record<string, string> = {
  study: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400",
  work: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400",
  meeting: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400",
  personal: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400",
  break: "bg-neutral-100 text-neutral-700 dark:bg-neutral-500/15 dark:text-neutral-400",
};

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`badge ${priorityColors[priority] ?? priorityColors.medium}`}>
      {priority}
    </span>
  );
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <span className={`badge ${typeColors[type] ?? typeColors.personal}`}>
      {type}
    </span>
  );
}

export function StatCard({
  label, value, hint, icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-3xl font-bold tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {icon && (
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
