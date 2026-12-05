import { useEffect, useState } from 'react';
import { Dumbbell, Minus, Plus, Trash2, X } from 'lucide-react';
import type { Exercise } from '../types/workout';
import type { ExerciseDraft } from '../utils/workoutLogic';

interface ExerciseFormModalProps {
  mode: 'add' | 'edit';
  dayTitle: string;
  defaultMuscleFocus: string;
  initialExercise?: Exercise;
  onCancel: () => void;
  onSave: (draft: ExerciseDraft) => void;
  onRequestDelete?: (exercise: Exercise) => void;
}

const REST_PRESETS = [60, 90, 120, 150];

export function ExerciseFormModal({
  mode,
  dayTitle,
  defaultMuscleFocus,
  initialExercise,
  onCancel,
  onSave,
  onRequestDelete,
}: ExerciseFormModalProps) {
  const [name, setName] = useState(initialExercise?.name ?? '');
  const [targetMuscle, setTargetMuscle] = useState(
    initialExercise?.targetMuscle ?? defaultMuscleFocus,
  );
  const [sets, setSets] = useState<number>(initialExercise?.sets ?? 3);
  const [reps, setReps] = useState(initialExercise?.reps ?? '10-12');
  const [restSeconds, setRestSeconds] = useState<string>(
    String(initialExercise?.restSeconds ?? 90),
  );
  const [tip1, setTip1] = useState(initialExercise?.tips[0] ?? '');
  const [tip2, setTip2] = useState(initialExercise?.tips[1] ?? '');
  const [tip3, setTip3] = useState(initialExercise?.tips[2] ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const parsedRest = Math.min(600, Math.max(15, Number.parseInt(restSeconds, 10) || 60));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama gerakan wajib diisi.');
      return;
    }
    onSave({
      name: name.trim(),
      targetMuscle: targetMuscle.trim() || defaultMuscleFocus,
      sets,
      reps: reps.trim() || '10-12',
      restSeconds: parsedRest,
      tips: [tip1.trim(), tip2.trim(), tip3.trim()],
    });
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
        aria-labelledby="exercise-form-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-900 text-zinc-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
              aria-hidden="true"
            >
              <Dumbbell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 id="exercise-form-title" className="text-base font-bold text-zinc-50 truncate">
                {mode === 'add' ? 'Tambah Gerakan Latihan' : 'Edit Gerakan Latihan'}
              </h2>
              <p className="text-xs text-zinc-400 truncate">{dayTitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup form gerakan"
            className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Nama Gerakan */}
            <div>
              <label
                htmlFor="exercise-name-input"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Nama Gerakan
              </label>
              <input
                id="exercise-name-input"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Contoh: Cable Crossover / Dumbbell Fly"
                className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
              {error && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {error}
                </p>
              )}
            </div>

            {/* Target Otot */}
            <div>
              <label
                htmlFor="exercise-muscle-input"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Target Otot
              </label>
              <input
                id="exercise-muscle-input"
                type="text"
                maxLength={60}
                value={targetMuscle}
                onChange={(e) => setTargetMuscle(e.target.value)}
                placeholder="Contoh: Dada Atas, Bahu Depan"
                className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
            </div>

            {/* Sets & Reps Row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Jumlah Set
                </span>
                <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => setSets((s) => Math.max(1, s - 1))}
                    aria-label="Kurangi jumlah set"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span
                    data-testid="exercise-form-sets-value"
                    className="font-mono text-sm font-bold text-emerald-400 tabular-nums"
                  >
                    {sets} Set
                  </span>
                  <button
                    type="button"
                    onClick={() => setSets((s) => Math.min(10, s + 1))}
                    aria-label="Tambah jumlah set"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="exercise-reps-input"
                  className="block text-xs font-semibold text-zinc-300 mb-1.5"
                >
                  Target Reps
                </label>
                <input
                  id="exercise-reps-input"
                  type="text"
                  maxLength={20}
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="10-12"
                  className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                />
              </div>
            </div>

            {/* Rest Seconds */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="exercise-rest-input"
                  className="text-xs font-semibold text-zinc-300"
                >
                  Durasi Istirahat (detik)
                </label>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {parsedRest} dtk
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {REST_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setRestSeconds(String(sec))}
                    className={`min-h-[40px] rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      parsedRest === sec
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                <input
                  id="exercise-rest-input"
                  type="text"
                  inputMode="numeric"
                  value={restSeconds}
                  onChange={(e) => setRestSeconds(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                  aria-label="Durasi istirahat kustom detik"
                  className="min-h-[40px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2 text-center font-mono text-xs tabular-nums text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                />
              </div>
            </div>

            {/* 3-Point Technique Guide */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <span className="block text-xs font-semibold text-zinc-300">
                Panduan Teknik Singkat (Opsional, 3 Poin)
              </span>
              <input
                type="text"
                value={tip1}
                onChange={(e) => setTip1(e.target.value)}
                aria-label="Panduan teknik poin 1"
                placeholder="Poin 1: Posisi awal & stabilitas tubuh"
                className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
              <input
                type="text"
                value={tip2}
                onChange={(e) => setTip2(e.target.value)}
                aria-label="Panduan teknik poin 2"
                placeholder="Poin 2: Rentang gerak & kontrol beban"
                className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
              <input
                type="text"
                value={tip3}
                onChange={(e) => setTip3(e.target.value)}
                aria-label="Panduan teknik poin 3"
                placeholder="Poin 3: Pernapasan & puncak kontraksi"
                className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex items-center justify-between gap-2.5 border-t border-zinc-800 bg-zinc-950/85 px-5 py-3.5">
            {mode === 'edit' && initialExercise && onRequestDelete ? (
              <button
                type="button"
                onClick={() => onRequestDelete(initialExercise)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-950/25 px-3.5 text-xs sm:text-sm font-semibold text-red-300 hover:bg-red-950/50 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[42px] rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 hover:border-zinc-500 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                {mode === 'add' ? 'Tambah Gerakan' : 'Simpan'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
