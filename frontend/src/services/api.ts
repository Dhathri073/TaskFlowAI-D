const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

function token(): string | null {
  return localStorage.getItem("token");
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token()) headers["Authorization"] = `Bearer ${token()}`;

  const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (resp.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (!resp.ok) {
    let detail = `${resp.status} ${resp.statusText}`;
    try {
      const body = await resp.json();
      if (typeof body?.detail === "string") detail = body.detail;
      else if (body?.detail) detail = JSON.stringify(body.detail);
      else if (body?.message) detail = body.message;
    } catch {
      /* non-JSON error */
    }
    throw new Error(detail);
  }
  if (resp.status === 204) return undefined as T;
  return resp.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

// ---------------------------------------------------------------- auth
export const authApi = {
  register: (email: string, password: string, fullName: string) =>
    api.post<{ access_token: string }>("/auth/register", {
      email, password, full_name: fullName,
    }),
  login: (email: string, password: string) =>
    api.post<{ access_token: string }>("/auth/login", { email, password }),
  me: () => api.get<import("../types").User>("/auth/me"),
  updateMe: (data: { full_name?: string; password?: string }) =>
    api.put<import("../types").User>("/auth/me", data),
};

// ---------------------------------------------------------------- tasks
export const tasksApi = {
  list: (params: Record<string, string | number | boolean> = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)]),
    );
    return api.get<import("../types").Task[]>(`/tasks?${q}`);
  },
  get: (id: number) => api.get<import("../types").Task>(`/tasks/${id}`),
  create: (data: import("../types").TaskInput) =>
    api.post<import("../types").Task>("/tasks", data),
  update: (id: number, data: Partial<import("../types").TaskInput>) =>
    api.put<import("../types").Task>(`/tasks/${id}`, data),
  remove: (id: number) => api.delete<void>(`/tasks/${id}`),
  next: () => api.get<import("../types").Task | null>("/tasks/next"),
};

// ---------------------------------------------------------------- planner
export const plannerApi = {
  generate: (date?: string) =>
    api.post<import("../types").DailyPlan>(`/planner/generate${date ? `?date=${date}` : ""}`),
  today: () => api.get<import("../types").DailyPlan>("/planner/today"),
};

// ---------------------------------------------------------------- calendar
export const calendarApi = {
  events: (start?: string, end?: string) => {
    const q = new URLSearchParams();
    if (start) q.set("start", start);
    if (end) q.set("end", end);
    return api.get<import("../types").CalendarEventItem[]>(`/calendar/events?${q}`);
  },
  create: (data: Omit<import("../types").CalendarEventItem, "id" | "created_at" | "updated_at">) =>
    api.post<{ event: import("../types").CalendarEventItem | null; conflicts: import("../types").EventConflict[]; message: string }>(
      "/calendar/events", data,
    ),
  update: (id: number, data: Record<string, unknown>) =>
    api.put<import("../types").CalendarEventItem>(`/calendar/events/${id}`, data),
  remove: (id: number) => api.delete<void>(`/calendar/events/${id}`),
  conflicts: (start: string, end: string) =>
    api.get<import("../types").EventConflict[]>(
      `/calendar/conflicts?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`),
};

// ---------------------------------------------------------------- ai
export const aiApi = {
  chat: (message: string, conversationId: number | null) =>
    api.post<import("../types").ChatResponse>("/ai/chat", {
      message, conversation_id: conversationId,
    }),
  conversations: () => api.get<import("../types").Conversation[]>("/ai/conversations"),
  messages: (id: number) =>
    api.get<import("../types").ChatMessage[]>(`/ai/conversations/${id}`),
  deleteConversation: (id: number) => api.delete<void>(`/ai/conversations/${id}`),
};

// ---------------------------------------------------------------- emails
export const emailsApi = {
  list: () => api.get<import("../types").EmailDraftItem[]>("/emails"),
  generate: (data: { purpose: string; recipient?: string; key_points?: string; tone?: string; context?: string }) =>
    api.post<import("../types").EmailDraftItem>("/emails/draft", data),
  create: (data: { subject: string; to: string; body: string; tone: string }) =>
    api.post<import("../types").EmailDraftItem>("/emails", data),
  update: (id: number, data: Record<string, unknown>) =>
    api.put<import("../types").EmailDraftItem>(`/emails/${id}`, data),
  remove: (id: number) => api.delete<void>(`/emails/${id}`),
  requestSend: (id: number) =>
    api.post<{ pending_approval_id: number; message: string }>(`/emails/${id}/send`),
};

// ---------------------------------------------------------------- notes
export const notesApi = {
  list: () => api.get<import("../types").NoteItem[]>("/notes"),
  create: (data: { title: string; content: string }) =>
    api.post<import("../types").NoteItem>("/notes", data),
  update: (id: number, data: { title?: string; content?: string }) =>
    api.put<import("../types").NoteItem>(`/notes/${id}`, data),
  remove: (id: number) => api.delete<void>(`/notes/${id}`),
  summarise: (data: { note_id?: number; text?: string }) =>
    api.post<import("../types").SummaryResult>("/notes/summarise", data),
  actionItems: (data: { note_id?: number; text?: string; create_tasks?: boolean }) =>
    api.post<{ action_items: string[]; created_task_ids: number[] }>(
      "/notes/action-items", data),
  /** Upload a file (.txt .md .csv .pdf .docx) — returns a SummaryResult and saves a Note. */
  uploadFile: async (file: File): Promise<import("../types").SummaryResult> => {
    const tok = token();
    const form = new FormData();
    form.append("file", file);
    const resp = await fetch(`${API_BASE}/notes/upload`, {
      method: "POST",
      headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      body: form,
    });
    if (!resp.ok) {
      let detail = `${resp.status} ${resp.statusText}`;
      try {
        const body = await resp.json();
        if (typeof body?.detail === "string") detail = body.detail;
      } catch { /* ignore */ }
      throw new Error(detail);
    }
    return resp.json();
  },
};

// ---------------------------------------------------------------- reminders
export const remindersApi = {
  list: (params: { upcoming?: boolean; due?: boolean } = {}) => {
    const q = new URLSearchParams();
    if (params.upcoming) q.set("upcoming", "true");
    if (params.due) q.set("due", "true");
    return api.get<import("../types").ReminderItem[]>(`/reminders?${q}`);
  },
  create: (data: { title: string; message?: string; kind?: string; remind_at: string }) =>
    api.post<import("../types").ReminderItem>("/reminders", data),
  remove: (id: number) => api.delete<void>(`/reminders/${id}`),
};

// ---------------------------------------------------------------- approvals
export const approvalsApi = {
  list: (status = "pending") =>
    api.get<import("../types").Approval[]>(`/approvals?status=${status}`),
  approve: (id: number, editedPayload?: Record<string, unknown>) =>
    api.post<{ ok: boolean; result: Record<string, unknown> }>(
      `/approvals/${id}/approve`, { edited_payload: editedPayload ?? null }),
  reject: (id: number) =>
    api.post<{ ok: boolean; message: string }>(`/approvals/${id}/reject`, {}),
};

// ---------------------------------------------------------------- preferences & memory
export const prefsApi = {
  get: () => api.get<import("../types").Preferences>("/preferences"),
  update: (data: import("../types").Preferences) =>
    api.put<import("../types").Preferences>("/preferences", data),
};

export const memoryApi = {
  list: () => api.get<{ id: number; kind: string; content: string; created_at: string }[]>("/memory"),
  add: (content: string, kind = "fact") => api.post<{ ok: boolean }>("/memory", { content, kind }),
  remove: (id: number) => api.delete<void>(`/memory/${id}`),
};

// ---------------------------------------------------------------- dashboard
export const dashboardApi = {
  get: () => api.get<import("../types").DashboardData>("/dashboard"),
  analytics: () => api.get<import("../types").AnalyticsData>("/analytics"),
  activities: () =>
    api.get<{ id: number; action: string; actor: string; detail: string | null; at: string }[]>(
      "/activities"),
};
