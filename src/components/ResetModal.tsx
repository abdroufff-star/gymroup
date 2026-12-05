import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';

interface ResetModalProps {
  dayTitle: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetModal({ dayTitle, onCancel, onConfirm }: ResetModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400"
              aria-hidden="true"
            >
              <RotateCcw className="h-5 w-5" />
            </div>
            <h2 id="reset-modal-title" className="text-base font-bold text-zinc-50">
              Reset {dayTitle}?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog reset"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
          Tindakan ini hanya menghapus tanda centang selesai pada{' '}
          <strong className="font-semibold text-zinc-100">{dayTitle}</strong>. Catatan beban &amp;
          reps terakhir, GIF lokal, serta link YouTube yang tersimpan tetap aman dan tidak dihapus.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[42px] rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            Ya, Reset Centang
          </button>
        </div>
      </div>
    </div>
  );
}
