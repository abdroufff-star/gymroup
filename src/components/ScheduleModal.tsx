import { useEffect } from 'react';
import { CalendarDays, ChevronRight, HardDrive, Moon, X } from 'lucide-react';
import { WEEKLY_SCHEDULE } from '../data/program';
import type { DayId, WorkoutDay } from '../types/workout';
import { formatBytes } from '../utils/workoutLogic';

interface ScheduleModalProps {
  program: WorkoutDay[];
  activeDayId: DayId;
  gifCount: number;
  gifTotalBytes: number;
  onSelectDay: (dayId: DayId) => void;
  onClose: () => void;
}

export function ScheduleModal({
  program,
  activeDayId,
  gifCount,
  gifTotalBytes,
  onSelectDay,
  onClose,
}: ScheduleModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const dayMap = new Map(program.map((d) => [d.id, d]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-modal-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-900 text-zinc-100 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <div>
              <h2 id="schedule-modal-title" className="text-base sm:text-lg font-bold text-zinc-50">
                Jadwal Mingguan PPLUL
              </h2>
              <p className="text-xs text-zinc-400">5 Hari Latihan · 2 Hari Pemulihan</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal jadwal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <ul className="divide-y divide-zinc-800/80">
            {WEEKLY_SCHEDULE.map((item) => {
              const liveDay = item.dayId ? dayMap.get(item.dayId) : undefined;
              const displayTitle = liveDay ? liveDay.shortLabel : item.title;
              const displayDetail = liveDay
                ? `${liveDay.muscleFocus} • ${liveDay.exercises.length} gerakan`
                : item.detail;
              const isCurrent = item.dayId === activeDayId;
              const content = (
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          item.isRest ? 'text-zinc-500' : 'text-emerald-400'
                        }`}
                      >
                        {item.dayName}
                      </span>
                      <span aria-hidden="true" className="text-zinc-700">
                        ·
                      </span>
                      <span className="font-semibold text-zinc-100">{displayTitle}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true" className="text-zinc-700">
                            ·
                          </span>
                          <span className="text-emerald-400 font-medium">Aktif</span>
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">{displayDetail}</p>
                  </div>

                  {item.isRest ? (
                    <Moon className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                  )}
                </div>
              );

              if (!item.dayId) {
                return (
                  <li key={item.dayName} className="opacity-80">
                    {content}
                  </li>
                );
              }

              return (
                <li key={item.dayName}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDay(item.dayId!);
                      onClose();
                    }}
                    className="w-full text-left hover:bg-zinc-800/40 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    {content}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Local GIF Storage Summary */}
          <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <HardDrive className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Penyimpanan GIF Lokal (IndexedDB)</span>
            </div>
            <span
              data-testid="schedule-gif-storage"
              className="font-mono font-semibold text-emerald-400 tabular-nums shrink-0"
            >
              {gifCount} GIF · {formatBytes(gifTotalBytes)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
