import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HardDrive, Pencil, Plus, RotateCcw } from 'lucide-react';
import { WORKOUT_PROGRAM } from './data/program';
import type {
  DayId,
  Exercise,
  ExerciseLogsMap,
  GifSummaryItem,
  PersonalRecordsMap,
  RestTimerState,
  ToastMessage,
  ToastVariant,
  WorkoutDay,
  YouTubeLinksMap,
} from './types/workout';
import {
  STORAGE_KEYS,
  type ExerciseDraft,
  addExerciseToDay,
  calculateDayProgress,
  clearDayPrHighlights,
  evaluatePersonalRecord,
  formatBytes,
  formatWeightKg,
  isValidDayId,
  normalizeLogs,
  normalizePersonalRecords,
  normalizeProgram,
  removeExerciseFromDay,
  resetDayCompletion,
  toggleSetCompleted,
  updateExerciseInDay,
  updateSetField,
  updateWorkoutDayInfo,
} from './utils/workoutLogic';
import { deleteGifFromDb, getAllGifsFromDb, saveGifToDb } from './utils/gifDb';
import { playTimerCompleteBeep } from './utils/audio';
import { Header } from './components/Header';
import { ExerciseCard } from './components/ExerciseCard';
import { RestTimer } from './components/RestTimer';
import { GuideModal } from './components/GuideModal';
import { ScheduleModal } from './components/ScheduleModal';
import { ResetModal } from './components/ResetModal';
import { EditDayModal } from './components/EditDayModal';
import { ExerciseFormModal } from './components/ExerciseFormModal';
import { DeleteExerciseModal } from './components/DeleteExerciseModal';
import { ToastContainer } from './components/ToastContainer';

function loadInitialProgram(): WorkoutDay[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRAM);
    if (raw) {
      return normalizeProgram(JSON.parse(raw), WORKOUT_PROGRAM);
    }
  } catch {
    // Fallback to default program
  }
  return normalizeProgram(null, WORKOUT_PROGRAM);
}

function loadInitialActiveDay(): DayId {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_DAY);
    if (isValidDayId(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'day1';
}

function loadInitialLogs(program: WorkoutDay[]): ExerciseLogsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (raw) {
      return normalizeLogs(JSON.parse(raw), program);
    }
  } catch {
    // Fallback to clean initial state
  }
  return normalizeLogs(null, program);
}

function loadInitialYouTubeLinks(): YouTubeLinksMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.YOUTUBE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const clean: YouTubeLinksMap = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (typeof v === 'string' && v.trim()) {
            clean[k] = v.trim();
          }
        }
        return clean;
      }
    }
  } catch {
    // Fallback to empty map
  }
  return {};
}

function loadInitialPersonalRecords(): PersonalRecordsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PERSONAL_RECORDS);
    if (raw) {
      return normalizePersonalRecords(JSON.parse(raw));
    }
  } catch {
    // Fallback to empty records
  }
  return {};
}

function loadInitialSessionPrBroken(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION_PR_BROKEN);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const clean: Record<string, boolean> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (v === true) clean[k] = true;
        }
        return clean;
      }
    }
  } catch {
    // Fallback to empty map
  }
  return {};
}

export default function App() {
  const [program, setProgram] = useState<WorkoutDay[]>(loadInitialProgram);
  const [activeDayId, setActiveDayId] = useState<DayId>(loadInitialActiveDay);
  const [logs, setLogs] = useState<ExerciseLogsMap>(() => loadInitialLogs(loadInitialProgram()));
  const [youtubeLinks, setYoutubeLinks] = useState<YouTubeLinksMap>(loadInitialYouTubeLinks);
  const [personalRecords, setPersonalRecords] = useState<PersonalRecordsMap>(
    loadInitialPersonalRecords,
  );
  const [sessionPrBroken, setSessionPrBroken] = useState<Record<string, boolean>>(
    loadInitialSessionPrBroken,
  );
  const [gifs, setGifs] = useState<Record<string, GifSummaryItem>>({});
  const [timer, setTimer] = useState<RestTimerState | null>(null);

  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isEditDayOpen, setIsEditDayOpen] = useState(false);
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [deletingExercise, setDeletingExercise] = useState<Exercise | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const gifsRef = useRef(gifs);
  gifsRef.current = gifs;

  const personalRecordsRef = useRef(personalRecords);
  personalRecordsRef.current = personalRecords;

  const activeDayIndex = useMemo(() => {
    const idx = program.findIndex((d) => d.id === activeDayId);
    return idx >= 0 ? idx : 0;
  }, [program, activeDayId]);

  const activeDay = program[activeDayIndex] ?? program[0];

  const dayProgress = useMemo(
    () => calculateDayProgress(logs, activeDay),
    [logs, activeDay],
  );

  const { gifCount, gifTotalBytes } = useMemo(() => {
    const items = Object.values(gifs);
    let total = 0;
    for (const item of items) {
      total += item.size;
    }
    return { gifCount: items.length, gifTotalBytes: total };
  }, [gifs]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, variant: ToastVariant = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Persist customized program
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRAM, JSON.stringify(program));
    } catch {
      // Ignore quota errors
    }
  }, [program]);

  // Persist activeDayId
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_DAY, activeDayId);
    } catch {
      // Ignore quota errors
    }
  }, [activeDayId]);

  // Persist workout logs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch {
      // Ignore quota errors
    }
  }, [logs]);

  // Persist YouTube links
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.YOUTUBE, JSON.stringify(youtubeLinks));
    } catch {
      // Ignore quota errors
    }
  }, [youtubeLinks]);

  // Persist Personal Records
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PERSONAL_RECORDS, JSON.stringify(personalRecords));
    } catch {
      // Ignore quota errors
    }
  }, [personalRecords]);

  // Persist current session PR badge highlights
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION_PR_BROKEN, JSON.stringify(sessionPrBroken));
    } catch {
      // Ignore quota errors
    }
  }, [sessionPrBroken]);

  // Hydrate saved GIFs from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    getAllGifsFromDb()
      .then((records) => {
        if (cancelled) return;
        const map: Record<string, GifSummaryItem> = {};
        for (const rec of records) {
          if (rec.blob instanceof Blob) {
            map[rec.exerciseId] = {
              exerciseId: rec.exerciseId,
              url: URL.createObjectURL(rec.blob),
              size: rec.size || rec.blob.size,
              fileName: rec.fileName || `${rec.exerciseId}.gif`,
              updatedAt: rec.updatedAt || Date.now(),
            };
          }
        }
        setGifs(map);
      })
      .catch(() => {
        // IndexedDB may be unavailable in restricted contexts; fail gracefully
      });

    return () => {
      cancelled = true;
      for (const item of Object.values(gifsRef.current)) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, []);

  // Rest timer 1-second tick loop
  useEffect(() => {
    if (!timer || !timer.isRunning) return;

    const interval = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev || !prev.isRunning) return prev;
        if (prev.remainingSeconds <= 1) {
          playTimerCompleteBeep();
          notify(`Istirahat selesai (${prev.exerciseName}). Siap untuk set berikutnya!`, 'success');
          return null;
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timer?.isRunning, timer?.exerciseId, notify]);

  const handleStartTimer = useCallback((exercise: Exercise) => {
    setTimer({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      totalSeconds: exercise.restSeconds,
      remainingSeconds: exercise.restSeconds,
      isRunning: true,
    });
  }, []);

  const handleUpdateField = useCallback(
    (exerciseId: string, setIndex: number, field: 'weight' | 'reps', value: string) => {
      setLogs((prev) => updateSetField(prev, exerciseId, setIndex, field, value));
    },
    [],
  );

  const handleToggleSet = useCallback(
    (exercise: Exercise, setIndex: number) => {
      let triggeredRest = false;
      let completedRowWeight = '';
      let completedRowReps = '';

      setLogs((prev) => {
        const { nextLogs, nowCompleted } = toggleSetCompleted(prev, exercise.id, setIndex);
        triggeredRest = nowCompleted;
        const row = nextLogs[exercise.id]?.[setIndex];
        if (row) {
          completedRowWeight = row.weight;
          completedRowReps = row.reps;
        }
        return nextLogs;
      });

      // Schedule timer & PR evaluation cleanly after state update calculation
      queueMicrotask(() => {
        if (!triggeredRest) return;
        handleStartTimer(exercise);

        const prEval = evaluatePersonalRecord(
          personalRecordsRef.current,
          exercise.id,
          completedRowWeight,
          completedRowReps,
        );
        if (prEval.updated) {
          setPersonalRecords(prEval.nextRecords);
          if (prEval.surpassedPrevious) {
            setSessionPrBroken((prev) => ({ ...prev, [exercise.id]: true }));
            notify(
              `PR Baru! ${exercise.name}: ${formatWeightKg(prEval.newWeight)} kg (+${formatWeightKg(prEval.deltaKg)} kg)`,
              'success',
            );
          }
        }
      });
    },
    [handleStartTimer, notify],
  );

  const handleAdjustTimer = useCallback((delta: number) => {
    setTimer((prev) => {
      if (!prev) return null;
      const nextRem = Math.max(5, prev.remainingSeconds + delta);
      const nextTotal = Math.max(prev.totalSeconds, nextRem);
      return {
        ...prev,
        remainingSeconds: nextRem,
        totalSeconds: nextTotal,
      };
    });
  }, []);

  const handleToggleTimerPause = useCallback(() => {
    setTimer((prev) => (prev ? { ...prev, isRunning: !prev.isRunning } : null));
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimer((prev) =>
      prev ? { ...prev, remainingSeconds: prev.totalSeconds, isRunning: true } : null,
    );
  }, []);

  const handleDismissTimer = useCallback(() => {
    setTimer(null);
  }, []);

  const handleSaveGif = useCallback(async (exerciseId: string, blob: Blob, fileName: string) => {
    const record = {
      exerciseId,
      blob,
      size: blob.size,
      fileName,
      updatedAt: Date.now(),
    };
    await saveGifToDb(record);
    const nextUrl = URL.createObjectURL(blob);
    setGifs((prev) => {
      if (prev[exerciseId]) {
        URL.revokeObjectURL(prev[exerciseId].url);
      }
      return {
        ...prev,
        [exerciseId]: {
          exerciseId,
          url: nextUrl,
          size: blob.size,
          fileName,
          updatedAt: record.updatedAt,
        },
      };
    });
  }, []);

  const handleDeleteGif = useCallback(async (exerciseId: string) => {
    await deleteGifFromDb(exerciseId);
    setGifs((prev) => {
      const existing = prev[exerciseId];
      if (!existing) return prev;
      URL.revokeObjectURL(existing.url);
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
  }, []);

  const handleSaveYouTube = useCallback((exerciseId: string, url: string) => {
    setYoutubeLinks((prev) => ({ ...prev, [exerciseId]: url }));
  }, []);

  const handleDeleteYouTube = useCallback((exerciseId: string) => {
    setYoutubeLinks((prev) => {
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
  }, []);

  const handleConfirmResetDay = useCallback(() => {
    setLogs((prev) => resetDayCompletion(prev, activeDay));
    setSessionPrBroken((prev) => clearDayPrHighlights(prev, activeDay));
    setIsResetOpen(false);
    notify(
      `Centang ${activeDay.title} direset. Beban, reps, PR & media tetap tersimpan.`,
      'info',
    );
  }, [activeDay, notify]);

  const handleSaveDayInfo = useCallback(
    (shortLabel: string, muscleFocus: string) => {
      setProgram((prev) => updateWorkoutDayInfo(prev, activeDay.id, shortLabel, muscleFocus));
      setIsEditDayOpen(false);
      notify(`Jenis latihan diperbarui menjadi ${shortLabel}.`, 'success');
    },
    [activeDay.id, notify],
  );

  const handleAddExercise = useCallback(
    (draft: ExerciseDraft) => {
      const { nextProgram, nextLogs, createdExercise } = addExerciseToDay(
        program,
        logs,
        activeDay.id,
        draft,
      );
      setProgram(nextProgram);
      setLogs(nextLogs);
      setIsAddExerciseOpen(false);
      notify(`Gerakan "${createdExercise.name}" ditambahkan.`, 'success');
    },
    [program, logs, activeDay.id, notify],
  );

  const handleUpdateExercise = useCallback(
    (draft: ExerciseDraft) => {
      if (!editingExercise) return;
      const { nextProgram, nextLogs } = updateExerciseInDay(
        program,
        logs,
        activeDay.id,
        editingExercise.id,
        draft,
      );
      setProgram(nextProgram);
      setLogs(nextLogs);
      setEditingExercise(null);
      notify(`Gerakan "${draft.name}" diperbarui.`, 'success');
    },
    [editingExercise, program, logs, activeDay.id, notify],
  );

  const handleConfirmDeleteExercise = useCallback(async () => {
    if (!deletingExercise) return;
    const target = deletingExercise;
    const { nextProgram, nextLogs } = removeExerciseFromDay(
      program,
      logs,
      activeDay.id,
      target.id,
    );
    setProgram(nextProgram);
    setLogs(nextLogs);
    setDeletingExercise(null);
    setEditingExercise((prev) => (prev?.id === target.id ? null : prev));
    setGuideExercise((prev) => (prev?.id === target.id ? null : prev));
    setTimer((prev) => (prev?.exerciseId === target.id ? null : prev));
    setPersonalRecords((prev) => {
      if (!prev[target.id]) return prev;
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    setSessionPrBroken((prev) => {
      if (!prev[target.id]) return prev;
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    handleDeleteYouTube(target.id);
    if (gifsRef.current[target.id]) {
      try {
        await handleDeleteGif(target.id);
      } catch {
        // Ignore IndexedDB cleanup errors
      }
    }
    notify(`Gerakan "${target.name}" dihapus.`, 'info');
  }, [deletingExercise, program, logs, activeDay.id, handleDeleteYouTube, handleDeleteGif, notify]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Header
        program={program}
        activeDay={activeDay}
        activeDayId={activeDayId}
        logs={logs}
        onSelectDay={setActiveDayId}
        onOpenSchedule={() => setIsScheduleOpen(true)}
      />

      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-5 ${timer ? 'pb-40' : 'pb-12'}`}>
        {/* Content Sub-Header: Active Day Title, Muscle Focus, Edit Day, Add Exercise, Reset */}
        <section
          aria-label="Ringkasan hari aktif"
          className="mb-4 sm:mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-zinc-800/80 pb-3.5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-zinc-50 leading-tight truncate">
                {activeDay.title}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditDayOpen(true)}
                aria-label={`Edit jenis latihan ${activeDay.title}`}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                <span>Edit Jenis</span>
              </button>
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-zinc-400 truncate">
              <span className="text-zinc-200 font-medium">{activeDay.muscleFocus}</span>
              <span aria-hidden="true" className="mx-1.5 text-zinc-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-zinc-400">
                {activeDay.exercises.length} gerakan
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAddExerciseOpen(true)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span>Tambah Gerakan</span>
            </button>

            <button
              type="button"
              onClick={() => setIsResetOpen(true)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-200 hover:border-amber-500/50 hover:text-amber-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>Reset Hari Ini</span>
            </button>
          </div>
        </section>

        {/* Completion Banner when 100% of active day is done */}
        {dayProgress.totalSets > 0 && dayProgress.percentage === 100 && (
          <div
            role="status"
            className="mb-5 rounded-2xl border border-emerald-500/45 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200 flex items-center justify-between gap-3"
          >
            <span>
              Semua {dayProgress.totalSets} set pada <strong>{activeDay.title}</strong> selesai!
              Mantap, lanjutkan pemulihan dan nutrisi.
            </span>
          </div>
        )}

        {/* Exercise Cards Grid or Empty Day State */}
        {activeDay.exercises.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 px-6 py-12 text-center">
            <p className="text-base font-semibold text-zinc-200">
              Belum ada gerakan di {activeDay.title}
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Tambahkan gerakan latihan sesuai target otot Anda hari ini.
            </p>
            <button
              type="button"
              onClick={() => setIsAddExerciseOpen(true)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span>Tambah Gerakan Pertama</span>
            </button>
          </section>
        ) : (
          <>
            <section
              aria-label={`Daftar gerakan ${activeDay.title}`}
              className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start"
            >
              {activeDay.exercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  sets={logs[exercise.id] ?? []}
                  gif={gifs[exercise.id]}
                  hasYouTube={Boolean(youtubeLinks[exercise.id])}
                  personalRecord={personalRecords[exercise.id]}
                  isNewPr={Boolean(sessionPrBroken[exercise.id])}
                  onUpdateField={handleUpdateField}
                  onToggleSet={handleToggleSet}
                  onOpenGuide={setGuideExercise}
                  onStartTimer={handleStartTimer}
                  onEdit={setEditingExercise}
                  onDelete={setDeletingExercise}
                />
              ))}
            </section>

            {/* Bottom Quick Add Exercise Button */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setIsAddExerciseOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/45 px-4 text-sm font-semibold text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300 hover:bg-zinc-900/80 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Tambah Gerakan Baru ke {activeDay.title}</span>
              </button>
            </div>
          </>
        )}
      </main>

      {/* Footer with Local GIF Storage Indicator */}
      <footer className={`border-t border-zinc-800/80 bg-zinc-950/90 ${timer ? 'pb-36' : ''}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <HardDrive className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Penyimpanan GIF Lokal:</span>
            <span
              data-testid="footer-gif-storage"
              className="font-mono font-semibold text-zinc-200 tabular-nums"
            >
              {gifCount} GIF · {formatBytes(gifTotalBytes)}
            </span>
          </div>
          <p className="text-zinc-500">
            LATIHAN GYM ROUP · Data tersimpan otomatis di perangkat ini
          </p>
        </div>
      </footer>

      {/* Floating Rest Timer */}
      {timer && (
        <RestTimer
          timer={timer}
          onAdjust={handleAdjustTimer}
          onTogglePause={handleToggleTimerPause}
          onReset={handleResetTimer}
          onDismiss={handleDismissTimer}
        />
      )}

      {/* Modals */}
      {guideExercise && (
        <GuideModal
          exercise={guideExercise}
          gif={gifs[guideExercise.id]}
          youtubeUrl={youtubeLinks[guideExercise.id] ?? ''}
          onClose={() => setGuideExercise(null)}
          onSaveGif={handleSaveGif}
          onDeleteGif={handleDeleteGif}
          onSaveYouTube={handleSaveYouTube}
          onDeleteYouTube={handleDeleteYouTube}
          onNotify={notify}
        />
      )}

      {isScheduleOpen && (
        <ScheduleModal
          program={program}
          activeDayId={activeDayId}
          gifCount={gifCount}
          gifTotalBytes={gifTotalBytes}
          onSelectDay={setActiveDayId}
          onClose={() => setIsScheduleOpen(false)}
        />
      )}

      {isResetOpen && (
        <ResetModal
          dayTitle={activeDay.title}
          onCancel={() => setIsResetOpen(false)}
          onConfirm={handleConfirmResetDay}
        />
      )}

      {isEditDayOpen && (
        <EditDayModal
          day={activeDay}
          dayNumber={activeDayIndex + 1}
          onCancel={() => setIsEditDayOpen(false)}
          onSave={handleSaveDayInfo}
        />
      )}

      {isAddExerciseOpen && (
        <ExerciseFormModal
          mode="add"
          dayTitle={activeDay.title}
          defaultMuscleFocus={activeDay.muscleFocus}
          onCancel={() => setIsAddExerciseOpen(false)}
          onSave={handleAddExercise}
        />
      )}

      {editingExercise && (
        <ExerciseFormModal
          mode="edit"
          dayTitle={activeDay.title}
          defaultMuscleFocus={activeDay.muscleFocus}
          initialExercise={editingExercise}
          onCancel={() => setEditingExercise(null)}
          onSave={handleUpdateExercise}
          onRequestDelete={(ex) => {
            setEditingExercise(null);
            setDeletingExercise(ex);
          }}
        />
      )}

      {deletingExercise && (
        <DeleteExerciseModal
          exercise={deletingExercise}
          onCancel={() => setDeletingExercise(null)}
          onConfirm={handleConfirmDeleteExercise}
        />
      )}
    </div>
  );
}
