"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
}

interface ToastContextValue {
  showToast: (params: {
    variant?: ToastVariant;
    title?: string;
    message: string;
  }) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      variant = "info",
      title,
      message,
    }: {
      variant?: ToastVariant;
      title?: string;
      message: string;
    }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, message }]);
      setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  const api = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (message, title = "Success") =>
        showToast({ variant: "success", title, message }),
      error: (message, title = "Action Failed") =>
        showToast({ variant: "error", title, message }),
      info: (message, title = "Notice") =>
        showToast({ variant: "info", title, message }),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Toast Viewport */}
      <div
        aria-live="polite"
        className="fixed top-4 inset-x-4 sm:inset-x-auto sm:top-5 sm:right-5 sm:w-full sm:max-w-sm z-[100] flex flex-col gap-2.5 pointer-events-none"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.variant === "success";
          const isError = toast.variant === "error";
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-3xl p-3.5 pr-3 backdrop-blur-xl shadow-2xl border flex items-start gap-3 animate-in fade-in slide-in-from-top-3 duration-200 ${
                isError
                  ? "bg-[#211413]/95 border-[#E87A64]/50 text-[#F4F7EF]"
                  : isSuccess
                  ? "bg-[#162A17]/95 border-[#90A955]/50 text-[#F4F7EF]"
                  : "bg-[#162A17]/95 border-[#E9F4A3]/40 text-[#F4F7EF]"
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  isError
                    ? "bg-[#E87A64] text-[#0D1B0E]"
                    : isSuccess
                    ? "bg-[#90A955] text-[#0D1B0E]"
                    : "bg-[#E9F4A3] text-[#132613]"
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-4 h-4 stroke-[2.4]" />
                ) : isSuccess ? (
                  <CheckCircle2 className="w-4 h-4 stroke-[2.4]" />
                ) : (
                  <Info className="w-4 h-4 stroke-[2.4]" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p
                    className={`font-display text-sm font-bold leading-tight ${
                      isError
                        ? "text-[#F7B2A3]"
                        : isSuccess
                        ? "text-[#E9F4A3]"
                        : "text-white"
                    }`}
                  >
                    {toast.title}
                  </p>
                )}
                <p className="text-xs text-[#D6E2CF] leading-snug mt-0.5 break-words">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-[#9CB092] hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return ctx;
}
