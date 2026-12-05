import { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import type { Exercise } from '../types/workout';

interface DeleteExerciseModalProps {
  exercise: Exercise;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteExerciseModal({
  exercise,
  onCancel,
  onConfirm,
}: DeleteExerciseModalProps) {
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
        aria-labelledby="delete-exercise-title"
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 border border-red-500/30 text-red-400"
              aria-hidden="true"
            >
              <Trash2 className="h-5 w-5" />
            </div>
            <h2 id="delete-exercise-title" className="text-base font-bold text-zinc-50">
              Hapus Gerakan?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog hapus gerakan"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
          Gerakan <strong className="font-semibold text-zinc-100">{exercise.name}</strong> akan
          dihapus dari hari latihan ini beserta catatan set dan media panduannya.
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
            className="min-h-[42px] rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
          >
            Ya, Hapus Gerakan
          </button>
        </div>
      </div>
    </div>
  );
}
