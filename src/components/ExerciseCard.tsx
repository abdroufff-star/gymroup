import { Check, CheckCircle2, Film, Pencil, Timer, Trash2, Trophy } from 'lucide-react';
import type { Exercise, GifSummaryItem, PersonalRecord, SetLog } from '../types/workout';
import { formatWeightKg } from '../utils/workoutLogic';

interface ExerciseCardProps {
  exercise: Exercise;
  sets: SetLog[];
  gif?: GifSummaryItem;
  hasYouTube: boolean;
  personalRecord?: PersonalRecord;
  isNewPr?: boolean;
  onUpdateField: (
    exerciseId: string,
    setIndex: number,
    field: 'weight' | 'reps',
    value: string,
  ) => void;
  onToggleSet: (exercise: Exercise, setIndex: number) => void;
  onOpenGuide: (exercise: Exercise) => void;
  onStartTimer: (exercise: Exercise) => void;
  onEdit: (exercise: Exercise) => void;
  onDelete: (exercise: Exercise) => void;
}

export function ExerciseCard({
  exercise,
  sets,
  gif,
  hasYouTube,
  personalRecord,
  isNewPr = false,
  onUpdateField,
  onToggleSet,
  onOpenGuide,
  onStartTimer,
  onEdit,
  onDelete,
}: ExerciseCardProps) {
  const completedCount = sets.filter((s) => s.completed).length;
  const allCompleted = sets.length > 0 && completedCount === sets.length;
  const hasMedia = Boolean(gif) || hasYouTube;

  return (
    <article
      data-testid={`exercise-card-${exercise.id}`}
      data-completed={allCompleted ? 'true' : 'false'}
      className={`rounded-2xl border p-4 sm:p-5 transition-colors duration-200 ${
        allCompleted
          ? 'border-emerald-500/55 bg-emerald-950/15'
          : 'border-zinc-800/90 bg-zinc-900/85'
      }`}
    >
      {/* Top Header: Optional Auto-Loop GIF Thumbnail + Exercise Title + Quick Actions */}
      <div className="flex items-start gap-3.5">
        {gif && (
          <button
            type="button"
            onClick={() => onOpenGuide(exercise)}
            aria-label={`Lihat GIF panduan ${exercise.name}`}
            className="group relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-zinc-700/80 bg-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer"
          >
            <img
              src={gif.url}
              alt={`Animasi ${exercise.name}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <span className="absolute bottom-1 right-1 rounded bg-zinc-950/85 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-400 border border-emerald-500/30">
              GIF
            </span>
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-zinc-400 mb-0.5">
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {String(exercise.order).padStart(2, '0')}
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="truncate">{exercise.targetMuscle}</span>
              </div>
              <h3 className="text-base sm:text-[17px] font-semibold text-zinc-50 leading-snug">
                {exercise.name}
              </h3>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              {isNewPr && (
                <span
                  data-testid={`pr-badge-${exercise.id}`}
                  title={
                    personalRecord
                      ? `Personal Record baru: ${formatWeightKg(personalRecord.bestWeight)} kg`
                      : 'Personal Record baru'
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300"
                >
                  <Trophy className="h-3 w-3 text-amber-400" aria-hidden="true" />
                  <span>PR</span>
                </span>
              )}

              {allCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Selesai</span>
                </span>
              )}
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 font-mono tabular-nums">
            <span>
              {exercise.sets} Set × {exercise.reps} reps
            </span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>Istirahat {exercise.restSeconds} dtk</span>
            {personalRecord && personalRecord.bestWeight > 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span
                  data-testid={`pr-record-${exercise.id}`}
                  className={isNewPr ? 'font-semibold text-amber-300' : 'text-zinc-400'}
                >
                  Rekor {formatWeightKg(personalRecord.bestWeight)} kg
                </span>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenGuide(exercise)}
              aria-label={`GIF & Panduan untuk ${exercise.name}`}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
            >
              <Film className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>GIF &amp; Panduan</span>
              {hasMedia && (
                <span
                  data-testid={`media-dot-${exercise.id}`}
                  className="h-2 w-2 rounded-full bg-emerald-400"
                  title="Media panduan tersimpan"
                  aria-label="Media panduan tersimpan"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onStartTimer(exercise)}
              aria-label={`Mulai timer ${exercise.restSeconds} detik untuk ${exercise.name}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
            >
              <Timer className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Timer</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(exercise)}
              aria-label={`Edit gerakan ${exercise.name}`}
              title="Edit gerakan"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-2.5 text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(exercise)}
              aria-label={`Hapus gerakan ${exercise.name}`}
              title="Hapus gerakan"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-2.5 text-zinc-400 hover:border-red-500/50 hover:text-red-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Set Tracker Rows */}
      <div className="mt-4 pt-3 border-t border-zinc-800/80">
        <div
          className="grid grid-cols-[3.5rem_1fr_1fr_2.75rem] gap-2 px-1 pb-2 text-[11px] font-medium text-zinc-400"
          aria-hidden="true"
        >
          <span>Set</span>
          <span>Beban (kg)</span>
          <span>Reps</span>
          <span className="text-center">Cek</span>
        </div>

        <div className="space-y-2">
          {sets.map((setRow, idx) => {
            const setNum = idx + 1;
            return (
              <div
                key={setNum}
                className={`grid grid-cols-[3.5rem_1fr_1fr_2.75rem] items-center gap-2 rounded-xl px-1 py-0.5 transition-colors ${
                  setRow.completed ? 'bg-emerald-500/8' : ''
                }`}
              >
                <span
                  className={`font-mono text-xs font-semibold tabular-nums pl-1 ${
                    setRow.completed ? 'text-emerald-400' : 'text-zinc-300'
                  }`}
                >
                  Set {setNum}
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  value={setRow.weight}
                  onChange={(e) => onUpdateField(exercise.id, idx, 'weight', e.target.value)}
                  placeholder="0"
                  aria-label={`Beban kg Set ${setNum} ${exercise.name}`}
                  className={`min-h-[44px] w-full rounded-xl border px-3 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 transition-colors ${
                    setRow.completed
                      ? 'border-emerald-500/35 bg-zinc-950/80 text-emerald-200'
                      : 'border-zinc-800 bg-zinc-950/90 hover:border-zinc-700'
                  }`}
                />

                <input
                  type="text"
                  inputMode="numeric"
                  value={setRow.reps}
                  onChange={(e) => onUpdateField(exercise.id, idx, 'reps', e.target.value)}
                  placeholder={exercise.reps}
                  aria-label={`Reps Set ${setNum} ${exercise.name}`}
                  className={`min-h-[44px] w-full rounded-xl border px-3 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 transition-colors ${
                    setRow.completed
                      ? 'border-emerald-500/35 bg-zinc-950/80 text-emerald-200'
                      : 'border-zinc-800 bg-zinc-950/90 hover:border-zinc-700'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => onToggleSet(exercise, idx)}
                  aria-pressed={setRow.completed}
                  aria-label={
                    setRow.completed
                      ? `Batalkan selesai Set ${setNum} ${exercise.name}`
                      : `Tandai selesai Set ${setNum} ${exercise.name}`
                  }
                  className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer ${
                    setRow.completed
                      ? 'border-emerald-400 bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25'
                      : 'border-zinc-700/90 bg-zinc-950/90 text-zinc-400 hover:border-emerald-500/60 hover:text-emerald-300'
                  }`}
                >
                  <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
