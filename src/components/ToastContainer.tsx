import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/workout';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed top-3 left-3 right-3 z-50 mx-auto flex max-w-md flex-col gap-2"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
          ) : toast.variant === 'info' ? (
            <Info className="h-4 w-4 text-zinc-300 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          );

        const borderTone =
          toast.variant === 'error'
            ? 'border-red-500/40'
            : toast.variant === 'info'
              ? 'border-zinc-700'
              : 'border-emerald-500/45';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-2.5 rounded-xl border ${borderTone} bg-zinc-900/95 backdrop-blur-md px-3.5 py-2.5 text-xs sm:text-sm font-medium text-zinc-100 shadow-xl shadow-black/50`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icon}
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
