"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CircleCheck, Info, X } from "lucide-react";

import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  push: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (toast: ToastInput) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const item: ToastItem = {
        ...toast,
        id,
        variant: toast.variant ?? "info",
      };

      setToasts((current) => [...current.slice(-2), item]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:right-6 sm:left-auto sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl",
              toast.variant === "success" &&
                "border-emerald-400/25 bg-emerald-950/90 text-emerald-50",
              toast.variant === "error" &&
                "border-rose-400/25 bg-rose-950/90 text-rose-50",
              toast.variant === "info" &&
                "border-white/10 bg-[#0a1226]/95 text-foreground",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                toast.variant === "success" && "bg-emerald-400/15",
                toast.variant === "error" && "bg-rose-400/15",
                toast.variant === "info" && "bg-brand-indigo/15",
              )}
            >
              {toast.variant === "success" ? (
                <CircleCheck
                  className="size-3.5 text-emerald-300"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className={cn(
                    "size-3.5",
                    toast.variant === "error"
                      ? "text-rose-300"
                      : "text-brand-indigo",
                  )}
                  aria-hidden="true"
                />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug font-medium">{toast.title}</p>
              {toast.description ? (
                <p className="mt-1 text-xs leading-relaxed opacity-80">
                  {toast.description}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 opacity-60 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}
