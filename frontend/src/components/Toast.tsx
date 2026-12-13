import { createContext, ReactNode, useCallback, useContext, useState } from "react";

type ToastKind = "success" | "error";

interface ToastMessage {
  id: number;
  kind: ToastKind;
  text: string;
}

interface ToastContextValue {
  showSuccess: (text: string) => void;
  showError: (text: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((toastId: number) => {
    setToasts((current) => current.filter((item) => item.id !== toastId));
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, text: string) => {
      const toastId = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((current) => [...current, { id: toastId, kind, text }]);
      window.setTimeout(() => {
        removeToast(toastId);
      }, 4500);
    },
    [removeToast],
  );

  const showSuccess = useCallback((text: string) => pushToast("success", text), [pushToast]);
  const showError = useCallback((text: string) => pushToast("error", text), [pushToast]);

  return (
    <ToastContext.Provider value={{ showSuccess, showError }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg transition-all ${
              toast.kind === "success"
                ? "border-emerald-800 bg-emerald-950 text-emerald-50"
                : "border-red-800 bg-red-950 text-red-50"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="shrink-0 text-xs opacity-75 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              Close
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
