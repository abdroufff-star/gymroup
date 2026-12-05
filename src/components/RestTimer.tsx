import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import type { RestTimerState } from '../types/workout';
import { formatTimer } from '../utils/workoutLogic';

interface RestTimerProps {
  timer: RestTimerState;
  onAdjust: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onReset: () => void;
  onDismiss: () => void;
}

export function RestTimer({
  timer,
  onAdjust,
  onTogglePause,
  onReset,
  onDismiss,
}: RestTimerProps) {
  const ratio =
    timer.totalSeconds > 0
      ? Math.min(100, Math.max(0, (timer.remainingSeconds / timer.totalSeconds) * 100))
      : 0;

  return (
    <aside
      aria-label="Rest Timer"
      data-testid="floating-rest-timer"
      className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-xl rounded-2xl border border-emerald-500/45 bg-zinc-900/95 backdrop-blur-xl shadow-2xl shadow-black/75 overflow-hidden"
    >
      {/* Progress bar along top edge */}
      <div className="h-1 w-full bg-zinc-800">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-300"
          style={{ width: `${ratio}%` }}
        />
      </div>

      <div className="p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400"
              aria-hidden="true"
            >
              <Timer className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span
                  data-testid="rest-timer-countdown"
                  className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-emerald-400 tabular-nums leading-none"
                >
                  {formatTimer(timer.remainingSeconds)}
                </span>
                <span className="text-[11px] font-medium text-zinc-400">
                  {timer.isRunning ? 'Istirahat' : 'Dijeda'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-300 truncate">{timer.exerciseName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Skip dan tutup timer"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 text-xs font-semibold text-zinc-300 hover:border-zinc-500 hover:text-zinc-100 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Skip</span>
          </button>
        </div>

        {/* Control Row */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onAdjust(-15)}
            className="min-h-[40px] rounded-xl border border-zinc-800 bg-zinc-950/90 text-xs font-mono font-semibold text-zinc-200 hover:border-zinc-600 active:scale-95 transition-all cursor-pointer"
          >
            -15s
          </button>

          <button
            type="button"
            onClick={() => onAdjust(15)}
            className="min-h-[40px] rounded-xl border border-zinc-800 bg-zinc-950/90 text-xs font-mono font-semibold text-zinc-200 hover:border-zinc-600 active:scale-95 transition-all cursor-pointer"
          >
            +15s
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 active:scale-95 transition-all cursor-pointer"
          >
            {timer.isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lanjut</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timer"
            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950/90 text-xs font-semibold text-zinc-200 hover:border-zinc-600 active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
