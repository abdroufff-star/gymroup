import { CalendarDays, Check, Zap } from 'lucide-react';
import type { DayId, ExerciseLogsMap, WorkoutDay } from '../types/workout';
import { calculateDayProgress } from '../utils/workoutLogic';

interface HeaderProps {
  program: WorkoutDay[];
  activeDay: WorkoutDay;
  activeDayId: DayId;
  logs: ExerciseLogsMap;
  onSelectDay: (dayId: DayId) => void;
  onOpenSchedule: () => void;
}

export function Header({
  program,
  activeDay,
  activeDayId,
  logs,
  onSelectDay,
  onOpenSchedule,
}: HeaderProps) {
  const { completedSets, totalSets, percentage } = calculateDayProgress(logs, activeDay);

  return (
    <header className="sticky top-0 z-30 bg-zinc-950/92 backdrop-blur-md border-b border-zinc-800/80">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Row: Brand + Jadwal Action */}
        <div className="flex items-center justify-between gap-2.5 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
              aria-hidden="true"
            >
              <Zap className="h-4 w-4 sm:h-5 sm:w-5 fill-emerald-400/20" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-zinc-50 leading-tight truncate">
                LATIHAN GYM ROUP
              </h1>
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate leading-tight">
                Program 5 Hari PPLUL • Push Pull Legs Upper Lower
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSchedule}
            className="inline-flex min-h-[36px] sm:min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-zinc-100 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
          >
            <CalendarDays className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Jadwal</span>
          </button>
        </div>

        {/* 5-Day Horizontal Navigation Tabs */}
        <nav
          aria-label="Navigasi Hari Latihan"
          className="no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-1.5 overflow-x-auto pb-1.5"
        >
          <div role="tablist" aria-label="Pilih Hari Latihan" className="flex items-center gap-1.5">
            {program.map((day) => {
              const isActive = day.id === activeDayId;
              const dayProgress = calculateDayProgress(logs, day);
              const isDayDone =
                dayProgress.totalSets > 0 && dayProgress.completedSets === dayProgress.totalSets;

              return (
                <button
                  key={day.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectDay(day.id)}
                  className={`inline-flex min-h-[34px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-1 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/20'
                      : 'bg-zinc-900/90 text-zinc-400 border border-zinc-800/80 hover:text-zinc-100 hover:border-zinc-700'
                  }`}
                >
                  <span>{day.tabLabel}</span>
                  {isDayDone && (
                    <Check
                      className={`h-3.5 w-3.5 ${isActive ? 'text-zinc-950' : 'text-emerald-400'}`}
                      aria-label="Selesai"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Daily Progress Bar */}
        <div className="pb-2">
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs mb-1">
            <span className="font-medium text-zinc-300 truncate">{activeDay.title}</span>
            <div className="flex items-center gap-1.5 font-mono tabular-nums shrink-0">
              <span className="text-zinc-400">
                {completedSets}/{totalSets} set
              </span>
              <span className="text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-emerald-400">{percentage}%</span>
            </div>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres ${activeDay.title}`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-300 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
