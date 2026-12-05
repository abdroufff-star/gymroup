import { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import type { WorkoutDay } from '../types/workout';

interface EditDayModalProps {
  day: WorkoutDay;
  dayNumber: number;
  onCancel: () => void;
  onSave: (shortLabel: string, muscleFocus: string) => void;
}

const QUICK_SPLIT_PRESETS = [
  { label: 'Push', focus: 'Dada, Bahu, Trisep' },
  { label: 'Pull', focus: 'Punggung, Bahu Belakang, Bisep' },
  { label: 'Legs', focus: 'Kaki & Core' },
  { label: 'Upper', focus: 'Tubuh Atas' },
  { label: 'Lower', focus: 'Tubuh Bawah & Core' },
  { label: 'Full Body', focus: 'Seluruh Tubuh' },
];

export function EditDayModal({ day, dayNumber, onCancel, onSave }: EditDayModalProps) {
  const [shortLabel, setShortLabel] = useState(day.shortLabel);
  const [muscleFocus, setMuscleFocus] = useState(day.muscleFocus);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortLabel.trim()) {
      setError('Nama jenis latihan wajib diisi.');
      return;
    }
    onSave(shortLabel.trim(), muscleFocus.trim() || day.muscleFocus);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-day-modal-title"
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
              aria-hidden="true"
            >
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h2 id="edit-day-modal-title" className="text-base font-bold text-zinc-50">
                Edit Jenis Latihan Hari {dayNumber}
              </h2>
              <p className="text-xs text-zinc-400">Ubah nama sesi dan target otot utama</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog edit jenis latihan"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Quick Presets */}
          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">
              Preset cepat
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SPLIT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setShortLabel(preset.label);
                    setMuscleFocus(preset.focus);
                    setError('');
                  }}
                  className="min-h-[34px] rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs font-medium text-zinc-300 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-day-short-label"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Jenis Latihan (Nama Tab)
            </label>
            <input
              id="edit-day-short-label"
              type="text"
              maxLength={32}
              value={shortLabel}
              onChange={(e) => {
                setShortLabel(e.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Push, Chest & Back, Full Body"
              className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
            />
            {error && (
              <p role="alert" className="mt-1 text-xs text-red-400">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-day-muscle-focus"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Fokus Otot
            </label>
            <input
              id="edit-day-muscle-focus"
              type="text"
              maxLength={80}
              value={muscleFocus}
              onChange={(e) => setMuscleFocus(e.target.value)}
              placeholder="Contoh: Dada, Bahu, Trisep"
              className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[42px] rounded-xl border border-zinc-700 bg-zinc-950 px-4 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
