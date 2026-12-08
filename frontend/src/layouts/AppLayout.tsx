import { useEffect, useState } from "react";
import { useLocation as useRRLocation } from "react-router-dom";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, Bell, Bot, Calendar, ClipboardList, FileText,
  LayoutDashboard, LogOut, Mail, Menu, Moon, Settings,
  Sparkles, Sun, X, Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { approvalsApi, remindersApi } from "../services/api";
import { useReminderNotifications } from "../hooks/useReminderNotifications";

const NAV = [
  { to: "/dashboard",  label: "Dashboard",     icon: LayoutDashboard },
  { to: "/assistant",  label: "AI Assistant",   icon: Bot },
  { to: "/tasks",      label: "My Tasks",       icon: ClipboardList },
  { to: "/planner",    label: "Daily Planner",  icon: Sparkles },
  { to: "/calendar",   label: "Calendar",       icon: Calendar },
  { to: "/emails",     label: "Email Drafts",   icon: Mail },
  { to: "/notes",      label: "Notes",          icon: FileText },
  { to: "/reminders",  label: "Reminders",      icon: Bell },
  { to: "/analytics",  label: "Analytics",      icon: BarChart3 },
  { to: "/settings",   label: "Settings",       icon: Settings },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/assistant": "AI Assistant",
  "/tasks":     "My Tasks",
  "/planner":   "Daily Planner",
  "/calendar":  "Calendar",
  "/emails":    "Email Drafts",
  "/notes":     "Notes",
  "/reminders": "Reminders",
  "/analytics": "Analytics",
  "/settings":  "Settings",
};

/** Floating robot widget — bounces up/down, click opens assistant */
function RobotWidget() {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={() => navigate("/assistant")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title="Open AI Assistant"
      className={`fixed bottom-5 right-5 z-50 flex h-11 w-11 items-center justify-center rounded-xl
        border border-primary/30 bg-card text-foreground shadow-lg
        transition-all duration-200
        ${hovered ? "scale-110 shadow-[0_0_18px_rgba(249,115,22,0.45)] border-primary/60" : ""}
      `}
      style={{ boxShadow: hovered ? "0 0 0 3px rgba(249,115,22,0.18), 0 4px 16px rgba(0,0,0,0.4)" : "0 2px 10px rgba(0,0,0,0.3)" }}
    >
      <span className={`robot-float text-lg select-none ${hovered ? "[animation-play-state:paused]" : ""}`}>
        🤖
      </span>
    </button>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [dueCount, setDueCount] = useState(0);

  useReminderNotifications(toast, !!user);

  useEffect(() => {
    const load = () => {
      approvalsApi.list("pending").then((l) => setPendingCount(l.length)).catch(() => undefined);
      remindersApi.list({ upcoming: true })
        .then((l) => setDueCount(l.filter((r) => new Date(r.remind_at) <= new Date()).length))
        .catch(() => undefined);
    };
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [location.pathname]);

  const initials = (user?.full_name || user?.email || "?").charAt(0).toUpperCase();

  const pageTitle = PAGE_TITLES[location.pathname] ?? "TaskFlow AI";
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long",
  });

  const badge = (path: string) => {
    if (path === "/assistant" && pendingCount > 0)
      return <span className="ml-auto rounded-full bg-orange-500/25 px-1.5 py-0.5 text-[10px] font-bold text-orange-400">{pendingCount}</span>;
    if (path === "/reminders" && dueCount > 0)
      return <span className="ml-auto rounded-full bg-red-500/25 px-1.5 py-0.5 text-[10px] font-bold text-red-400">{dueCount}</span>;
    return null;
  };

  const sidebar = (
    <div className="flex h-full w-[220px] flex-col border-r border-border/40"
         style={{ background: theme === "dark" ? "hsl(20 15% 7%)" : "hsl(30 15% 10%)" }}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl"
             style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
          <Zap className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight text-white">
            TaskFlow <span className="text-gradient-orange">AI</span>
          </p>
          <p className="text-[9px] font-medium uppercase tracking-widest text-white/40">
            Your Daily Companion
          </p>
        </div>
      </div>

      {/* Workspace label */}
      <div className="px-4 pb-2">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-white/30">
          Workspace
        </p>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 mb-0.5 ${
                isActive
                  ? "text-white"
                  : "text-white/50 hover:bg-white/5 hover:text-white/80"
              }`
            }
            style={({ isActive }) =>
              isActive
                ? { background: "linear-gradient(90deg, rgba(185,65,15,0.7) 0%, rgba(234,108,10,0.5) 100%)" }
                : {}
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
            {badge(item.to)}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
               style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white/90">{user?.full_name || "User"}</p>
            <p className="truncate text-[11px] text-white/40">{user?.email}</p>
          </div>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="rounded-lg p-1.5 text-white/40 transition-colors hover:bg-white/10 hover:text-red-400"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden md:block">{sidebar}</aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center gap-4 border-b border-border/40 bg-card/80 px-6 py-3 backdrop-blur-sm">
          <button
            className="btn-secondary p-2 md:hidden"
            onClick={() => setMobileOpen(true)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <div className="hidden md:block">
            <p className="text-sm font-semibold">{pageTitle}</p>
            <p className="text-xs text-muted-foreground">{today}</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              className="btn-outline gap-2 text-xs"
              onClick={toggle}
            >
              {theme === "dark"
                ? <><Sun className="h-3.5 w-3.5" /> Light mode</>
                : <><Moon className="h-3.5 w-3.5" /> Dark mode</>}
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto px-5 py-6 md:px-8">
          <div className="mx-auto max-w-6xl animate-in">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Floating robot */}
      <RobotWidget />
    </div>
  );
}
