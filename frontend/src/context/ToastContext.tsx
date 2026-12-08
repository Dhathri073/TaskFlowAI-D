import {
  createContext, useCallback, useContext, useState,
} from "react";
import type { ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastState {
  toast: (kind: ToastKind, message: string) => void;
}

const ToastContext = createContext<ToastState | null>(null);

let nextId = 1;

const KIND_STYLES: Record<ToastKind, { border: string; icon: string; bg: string }> = {
  success: {
    border: "border-l-4 border-l-emerald-500",
    icon: "text-emerald-400",
    bg: "",
  },
  error: {
    border: "border-l-4 border-l-red-500",
    icon: "text-red-400",
    bg: "",
  },
  info: {
    border: "border-l-4 border-l-orange-500",
    icon: "text-orange-400",
    bg: "",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId++;
      setToasts((list) => [...list, { id, kind, message }]);
      setTimeout(() => remove(id), 5000);
    },
    [remove],
  );

  const icons: Record<ToastKind, ReactNode> = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />,
    error:   <XCircle className="h-4 w-4 shrink-0 text-red-400" />,
    info:    <Info className="h-4 w-4 shrink-0 text-orange-400" />,
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex w-80 flex-col gap-2.5">
        {toasts.map((t) => {
          const s = KIND_STYLES[t.kind];
          return (
            <div
              key={t.id}
              className={`toast-enter card flex items-start gap-3 p-3.5 shadow-raised ${s.border}`}
              role="status"
            >
              {icons[t.kind]}
              <p className="flex-1 text-sm leading-snug">{t.message}</p>
              <button
                onClick={() => remove(t.id)}
                className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastState {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
