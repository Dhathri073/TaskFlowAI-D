import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlarmClock, CalendarClock, CheckCircle2, ClipboardList,
  Clock, Sparkles, TrendingUp, BarChart as BarChartIcon,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie,
  PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { dashboardApi } from "../services/api";
import type { DashboardData } from "../types";
import { EmptyState, PriorityBadge, Spinner } from "../components/ui/Primitives";
import { fmtDate, fmtDateTime } from "../utils/format";
import { useAuth } from "../context/AuthContext";

const PRIORITY_COLORS = ["#ef4444", "#f59e0b", "#10b981"];

const STAT_CARDS = [
  {
    key: "total_tasks" as const,
    label: "Total tasks",
    icon: ClipboardList,
    iconBg: "bg-orange-500/20 text-orange-400",
  },
  {
    key: "completed_tasks" as const,
    label: "Completed",
    icon: CheckCircle2,
    iconBg: "bg-emerald-500/20 text-emerald-400",
    extra: (data: DashboardData) => {
      const r = data.total_tasks > 0 ? Math.round((data.completed_tasks / data.total_tasks) * 100) : 0;
      return `${r}% completion rate`;
    },
  },
  {
    key: "pending_tasks" as const,
    label: "Pending",
    icon: Clock,
    iconBg: "bg-amber-500/20 text-amber-400",
  },
  {
    key: "overdue_tasks" as const,
    label: "Overdue",
    icon: AlarmClock,
    iconBg: "bg-red-500/20 text-red-400",
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardApi.get()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your dashboard…" />;
  if (error) return <EmptyState title="Could not load the dashboard" description={error} icon={<Activity className="h-6 w-6" />} />;
  if (!data) return null;

  const pieData = Object.entries(data.priority_breakdown).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-5 animate-in">
      {/* ── Hero banner ── */}
      <div
        className="relative overflow-hidden rounded-2xl px-8 py-7"
        style={{
          background: "linear-gradient(135deg, #2c1810 0%, #3d1f0d 40%, #2a1a0e 100%)",
          border: "1px solid rgba(249,115,22,0.15)",
        }}
      >
        {/* Decorative glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-20"
             style={{ background: "radial-gradient(circle, #f97316 0%, transparent 70%)" }} />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-orange-400/80">
              ✦ Your Daily Brief
            </p>
            <h1 className="text-3xl font-bold leading-tight text-white">
              A little more focus.{" "}
              <span className="text-gradient-orange">A lot more flow.</span>
            </h1>
            <p className="mt-2 text-sm text-white/50">
              A clear view of your tasks, schedule, and the progress you have made.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30">Workspace</p>
            <p className="text-sm text-white/60">Ready when you are</p>
            <Link
              to="/assistant"
              className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2 text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Ask your assistant
            </Link>
          </div>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {STAT_CARDS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.key} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 text-3xl font-bold">{data[s.key]}</p>
                  {s.extra && (
                    <p className="mt-1 text-xs text-muted-foreground">{s.extra(data)}</p>
                  )}
                </div>
                <div className={`rounded-xl p-2.5 ${s.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-orange-400" />
            Task completion — last 7 days
          </h3>
          {data.completion_by_day.some((d) => d.completed > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.completion_by_day}>
                <defs>
                  <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#f97316" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} fontSize={11} tick={{ fill: "hsl(30 10% 55%)" }} />
                <YAxis allowDecimals={false} fontSize={11} tick={{ fill: "hsl(30 10% 55%)" }} />
                <Tooltip contentStyle={{ borderRadius: "0.75rem", fontSize: "12px", background: "hsl(20 12% 13%)", border: "1px solid hsl(20 10% 22%)" }} />
                <Area type="monotone" dataKey="completed" stroke="#f97316" fill="url(#cg)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No completions recorded yet — complete a task to see the trend.
            </p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold">Pending by priority</h3>
          {pieData.some((p) => p.value > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3}>
                  {pieData.map((_, i) => <Cell key={i} fill={PRIORITY_COLORS[i % PRIORITY_COLORS.length]} />)}
                </Pie>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                <Tooltip contentStyle={{ borderRadius: "0.75rem", fontSize: "12px", background: "hsl(20 12% 13%)", border: "1px solid hsl(20 10% 22%)" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">No pending tasks.</p>
          )}
        </div>
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="h-4 w-4 text-orange-400" /> Today's schedule
          </h3>
          {data.today_events.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              Nothing scheduled today.{" "}
              <Link className="font-medium text-primary hover:underline" to="/planner">Generate a plan</Link>.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.today_events.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" />
                    <span className="truncate">{e.title}</span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(e.start).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-sm font-semibold">Upcoming deadlines</h3>
          {data.upcoming_deadlines.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No upcoming deadlines.</p>
          ) : (
            <ul className="space-y-2">
              {data.upcoming_deadlines.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{t.title}</span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <PriorityBadge priority={t.priority} />
                    {fmtDate(t.deadline)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {data.overdue_list.length > 0 && (
          <div className="card border-l-4 border-l-red-500 p-5">
            <h3 className="mb-3 text-sm font-semibold text-destructive">Overdue tasks</h3>
            <ul className="space-y-2">
              {data.overdue_list.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{t.title}</span>
                  <span className="shrink-0 text-xs text-destructive">{fmtDate(t.deadline)}</span>
                </li>
              ))}
            </ul>
            <Link to="/tasks?filter=overdue" className="mt-3 inline-block text-xs font-medium text-primary hover:underline">
              View all overdue →
            </Link>
          </div>
        )}
      </div>

      {/* ── Recent activity ── */}
      <div className="card p-5">
        <h3 className="mb-3 text-sm font-semibold">Recent activity</h3>
        {data.recent_activities.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Activity will appear here as you and the agent work.</p>
        ) : (
          <ul className="divide-y divide-border/40">
            {data.recent_activities.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className={`badge text-[10px] ${a.actor === "agent" ? "bg-orange-500/20 text-orange-400" : "bg-muted text-muted-foreground"}`}>
                  {a.actor}
                </span>
                <span className="font-medium">{a.action.replace(/_/g, " ")}</span>
                {a.detail && <span className="line-clamp-1 truncate text-xs text-muted-foreground">{a.detail}</span>}
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">{fmtDateTime(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Weekly bar chart ── */}
      <div className="card p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <BarChartIcon className="h-4 w-4 text-emerald-400" />
          Completed per day (last 7 days)
        </h3>
        {data.completion_by_day.some((d) => d.completed > 0) ? (
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={data.completion_by_day} barSize={26}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} vertical={false} />
              <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} fontSize={11} tick={{ fill: "hsl(30 10% 55%)" }} />
              <YAxis allowDecimals={false} fontSize={11} tick={{ fill: "hsl(30 10% 55%)" }} />
              <Tooltip contentStyle={{ borderRadius: "0.75rem", fontSize: "12px", background: "hsl(20 12% 13%)", border: "1px solid hsl(20 10% 22%)" }} />
              <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">No data yet.</p>
        )}
      </div>
    </div>
  );
}
