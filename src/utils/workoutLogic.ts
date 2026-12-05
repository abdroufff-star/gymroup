import { WORKOUT_PROGRAM } from '../data/program';
import type {
  DayId,
  Exercise,
  ExerciseLogsMap,
  PersonalRecord,
  PersonalRecordsMap,
  SetLog,
  WorkoutDay,
} from '../types/workout';

export const STORAGE_KEYS = {
  LOGS: 'latihan_gym_roup_logs_v1',
  ACTIVE_DAY: 'latihan_gym_roup_active_day_v1',
  YOUTUBE: 'latihan_gym_roup_youtube_v1',
  PROGRAM: 'latihan_gym_roup_program_v1',
  PERSONAL_RECORDS: 'latihan_gym_roup_pr_v1',
  SESSION_PR_BROKEN: 'latihan_gym_roup_session_pr_v1',
} as const;

export interface ExerciseDraft {
  name: string;
  targetMuscle: string;
  sets: number;
  reps: string;
  restSeconds: number;
  tips: [string, string, string];
}

export function cloneDefaultProgram(program: WorkoutDay[] = WORKOUT_PROGRAM): WorkoutDay[] {
  return program.map((day) => ({
    ...day,
    exercises: day.exercises.map((ex) => ({
      ...ex,
      tips: [...ex.tips] as [string, string, string],
    })),
  }));
}

export function normalizeProgram(
  saved: unknown,
  fallback: WorkoutDay[] = WORKOUT_PROGRAM,
): WorkoutDay[] {
  const defaults = cloneDefaultProgram(fallback);
  if (!Array.isArray(saved) || saved.length !== defaults.length) {
    return defaults;
  }

  return defaults.map((defaultDay, dayIndex) => {
    const rawDay = saved[dayIndex] as Partial<WorkoutDay> | undefined;
    if (!rawDay || typeof rawDay !== 'object' || rawDay.id !== defaultDay.id) {
      return defaultDay;
    }

    const shortLabel =
      typeof rawDay.shortLabel === 'string' && rawDay.shortLabel.trim()
        ? rawDay.shortLabel.trim().slice(0, 32)
        : defaultDay.shortLabel;
    const dayNumber = dayIndex + 1;
    const tabLabel = `Hari ${dayNumber} (${shortLabel})`;
    const title = `Hari ${dayNumber}: ${shortLabel}`;
    const muscleFocus =
      typeof rawDay.muscleFocus === 'string' && rawDay.muscleFocus.trim()
        ? rawDay.muscleFocus.trim().slice(0, 80)
        : defaultDay.muscleFocus;

    if (!Array.isArray(rawDay.exercises)) {
      return { ...defaultDay, shortLabel, tabLabel, title, muscleFocus };
    }

    const exercises: Exercise[] = (rawDay.exercises as unknown[])
      .filter((item): item is Partial<Exercise> => Boolean(item && typeof item === 'object'))
      .map((item, exIdx) => {
        const rawTips = Array.isArray(item.tips) ? item.tips : [];
        const tips: [string, string, string] = [
          typeof rawTips[0] === 'string' && rawTips[0].trim()
            ? rawTips[0].trim()
            : 'Jaga postur tubuh tetap stabil dan kencangkan core sepanjang gerakan.',
          typeof rawTips[1] === 'string' && rawTips[1].trim()
            ? rawTips[1].trim()
            : 'Lakukan gerakan dengan rentang penuh dan tempo terkontrol.',
          typeof rawTips[2] === 'string' && rawTips[2].trim()
            ? rawTips[2].trim()
            : 'Atur napas teratur dan hindari momentum berlebihan.',
        ];
        const sets =
          typeof item.sets === 'number' && Number.isFinite(item.sets)
            ? Math.min(10, Math.max(1, Math.round(item.sets)))
            : 3;
        const restSeconds =
          typeof item.restSeconds === 'number' && Number.isFinite(item.restSeconds)
            ? Math.min(600, Math.max(15, Math.round(item.restSeconds)))
            : 60;
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim()
              : `${defaultDay.id}-custom-${exIdx + 1}`,
          dayId: defaultDay.id,
          order: exIdx + 1,
          name:
            typeof item.name === 'string' && item.name.trim()
              ? item.name.trim().slice(0, 80)
              : `Gerakan ${exIdx + 1}`,
          sets,
          reps:
            typeof item.reps === 'string' && item.reps.trim()
              ? item.reps.trim().slice(0, 20)
              : '10-12',
          restSeconds,
          targetMuscle:
            typeof item.targetMuscle === 'string' && item.targetMuscle.trim()
              ? item.targetMuscle.trim().slice(0, 60)
              : muscleFocus,
          tips,
        };
      });

    return {
      id: defaultDay.id,
      shortLabel,
      tabLabel,
      title,
      muscleFocus,
      exercises,
    };
  });
}

export function updateWorkoutDayInfo(
  program: WorkoutDay[],
  dayId: DayId,
  shortLabelInput: string,
  muscleFocusInput: string,
): WorkoutDay[] {
  const cleanShort = shortLabelInput.trim().slice(0, 32);
  const cleanFocus = muscleFocusInput.trim().slice(0, 80);
  if (!cleanShort) return program;

  return program.map((day, idx) => {
    if (day.id !== dayId) return day;
    const dayNum = idx + 1;
    return {
      ...day,
      shortLabel: cleanShort,
      tabLabel: `Hari ${dayNum} (${cleanShort})`,
      title: `Hari ${dayNum}: ${cleanShort}`,
      muscleFocus: cleanFocus || day.muscleFocus,
    };
  });
}

export function addExerciseToDay(
  program: WorkoutDay[],
  logs: ExerciseLogsMap,
  dayId: DayId,
  draft: ExerciseDraft,
  customId?: string,
): { nextProgram: WorkoutDay[]; nextLogs: ExerciseLogsMap; createdExercise: Exercise } {
  const sets = Math.min(10, Math.max(1, Math.round(draft.sets)));
  const restSeconds = Math.min(600, Math.max(15, Math.round(draft.restSeconds)));
  const id =
    customId || `${dayId}-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  let createdExercise: Exercise | null = null;

  const nextProgram = program.map((day) => {
    if (day.id !== dayId) return day;
    const nextOrder = day.exercises.length + 1;
    const newEx: Exercise = {
      id,
      dayId,
      order: nextOrder,
      name: draft.name.trim(),
      targetMuscle: draft.targetMuscle.trim() || day.muscleFocus,
      sets,
      reps: draft.reps.trim() || '10-12',
      restSeconds,
      tips: [
        draft.tips[0].trim() || 'Jaga postur tubuh tetap stabil dan kencangkan core sepanjang gerakan.',
        draft.tips[1].trim() || 'Lakukan gerakan dengan rentang penuh dan tempo terkontrol.',
        draft.tips[2].trim() || 'Atur napas teratur dan hindari momentum berlebihan.',
      ],
    };
    createdExercise = newEx;
    return {
      ...day,
      exercises: [...day.exercises, newEx],
    };
  });

  const nextLogs: ExerciseLogsMap = {
    ...logs,
    [id]: Array.from({ length: sets }, () => ({
      weight: '',
      reps: '',
      completed: false,
    })),
  };

  if (!createdExercise) {
    throw new Error(`Day ${dayId} not found`);
  }

  return { nextProgram, nextLogs, createdExercise };
}

export function updateExerciseInDay(
  program: WorkoutDay[],
  logs: ExerciseLogsMap,
  dayId: DayId,
  exerciseId: string,
  draft: ExerciseDraft,
): { nextProgram: WorkoutDay[]; nextLogs: ExerciseLogsMap } {
  const sets = Math.min(10, Math.max(1, Math.round(draft.sets)));
  const restSeconds = Math.min(600, Math.max(15, Math.round(draft.restSeconds)));

  const nextProgram = program.map((day) => {
    if (day.id !== dayId) return day;
    return {
      ...day,
      exercises: day.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          name: draft.name.trim() || ex.name,
          targetMuscle: draft.targetMuscle.trim() || ex.targetMuscle,
          sets,
          reps: draft.reps.trim() || ex.reps,
          restSeconds,
          tips: [
            draft.tips[0].trim() || ex.tips[0],
            draft.tips[1].trim() || ex.tips[1],
            draft.tips[2].trim() || ex.tips[2],
          ] as [string, string, string],
        };
      }),
    };
  });

  const existingRows = logs[exerciseId] ?? [];
  const resizedRows: SetLog[] = Array.from({ length: sets }, (_, idx) => {
    if (idx < existingRows.length) {
      return existingRows[idx];
    }
    return { weight: '', reps: '', completed: false };
  });

  return {
    nextProgram,
    nextLogs: {
      ...logs,
      [exerciseId]: resizedRows,
    },
  };
}

export function removeExerciseFromDay(
  program: WorkoutDay[],
  logs: ExerciseLogsMap,
  dayId: DayId,
  exerciseId: string,
): { nextProgram: WorkoutDay[]; nextLogs: ExerciseLogsMap } {
  const nextProgram = program.map((day) => {
    if (day.id !== dayId) return day;
    const filtered = day.exercises
      .filter((ex) => ex.id !== exerciseId)
      .map((ex, idx) => ({ ...ex, order: idx + 1 }));
    return {
      ...day,
      exercises: filtered,
    };
  });

  const nextLogs = { ...logs };
  delete nextLogs[exerciseId];

  return { nextProgram, nextLogs };
}

export function createInitialLogs(program: WorkoutDay[] = WORKOUT_PROGRAM): ExerciseLogsMap {
  const logs: ExerciseLogsMap = {};
  for (const day of program) {
    for (const exercise of day.exercises) {
      logs[exercise.id] = Array.from({ length: exercise.sets }, () => ({
        weight: '',
        reps: '',
        completed: false,
      }));
    }
  }
  return logs;
}

export function normalizeLogs(
  saved: unknown,
  program: WorkoutDay[] = WORKOUT_PROGRAM,
): ExerciseLogsMap {
  const base = createInitialLogs(program);
  if (!saved || typeof saved !== 'object') {
    return base;
  }
  const record = saved as Record<string, unknown>;
  for (const day of program) {
    for (const exercise of day.exercises) {
      const existing = record[exercise.id];
      if (!Array.isArray(existing)) continue;
      base[exercise.id] = Array.from({ length: exercise.sets }, (_, idx) => {
        const row = existing[idx] as Partial<SetLog> | undefined;
        return {
          weight: typeof row?.weight === 'string' ? row.weight : '',
          reps: typeof row?.reps === 'string' ? row.reps : '',
          completed: Boolean(row?.completed),
        };
      });
    }
  }
  return base;
}

export function isValidDayId(value: unknown): value is DayId {
  return value === 'day1' || value === 'day2' || value === 'day3' || value === 'day4' || value === 'day5';
}

export function updateSetField(
  logs: ExerciseLogsMap,
  exerciseId: string,
  setIndex: number,
  field: 'weight' | 'reps',
  value: string,
): ExerciseLogsMap {
  const rows = logs[exerciseId];
  if (!rows || setIndex < 0 || setIndex >= rows.length) return logs;
  const sanitized = field === 'weight'
    ? value.replace(/[^0-9.,]/g, '').replace(',', '.').slice(0, 6)
    : value.replace(/[^0-9]/g, '').slice(0, 4);
  const nextRows = rows.map((row, i) => (i === setIndex ? { ...row, [field]: sanitized } : row));
  return { ...logs, [exerciseId]: nextRows };
}

export function toggleSetCompleted(
  logs: ExerciseLogsMap,
  exerciseId: string,
  setIndex: number,
): { nextLogs: ExerciseLogsMap; nowCompleted: boolean } {
  const rows = logs[exerciseId];
  if (!rows || setIndex < 0 || setIndex >= rows.length) {
    return { nextLogs: logs, nowCompleted: false };
  }
  const nowCompleted = !rows[setIndex].completed;
  const nextRows = rows.map((row, i) =>
    i === setIndex ? { ...row, completed: nowCompleted } : row,
  );
  return {
    nextLogs: { ...logs, [exerciseId]: nextRows },
    nowCompleted,
  };
}

export function resetDayCompletion(
  logs: ExerciseLogsMap,
  day: WorkoutDay,
): ExerciseLogsMap {
  const nextLogs: ExerciseLogsMap = { ...logs };
  for (const exercise of day.exercises) {
    const rows = nextLogs[exercise.id];
    if (!rows) continue;
    nextLogs[exercise.id] = rows.map((row) => ({
      ...row,
      completed: false,
    }));
  }
  return nextLogs;
}

export function isExerciseComplete(logs: ExerciseLogsMap, exercise: Exercise): boolean {
  const rows = logs[exercise.id];
  if (!rows || rows.length === 0) return false;
  return rows.every((row) => row.completed);
}

export function calculateDayProgress(
  logs: ExerciseLogsMap,
  day: WorkoutDay,
): { completedSets: number; totalSets: number; percentage: number } {
  let completedSets = 0;
  let totalSets = 0;
  for (const exercise of day.exercises) {
    const rows = logs[exercise.id];
    const count = rows ? rows.length : exercise.sets;
    totalSets += count;
    if (rows) {
      for (const row of rows) {
        if (row.completed) completedSets += 1;
      }
    }
  }
  const percentage = totalSets === 0 ? 0 : Math.round((completedSets / totalSets) * 100);
  return { completedSets, totalSets, percentage };
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') {
      id = parsed.searchParams.get('v');
    } else if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') {
      id = parts[1] ?? null;
    }
  }

  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    return null;
  }
  return id;
}

export function buildYouTubeSearchUrl(exerciseName: string): string {
  const query = `${exerciseName} exercise animation proper form`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function parseWeightKg(rawWeight: string): number {
  const normalized = rawWeight.trim().replace(',', '.');
  if (!normalized) return 0;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100) / 100;
}

export function formatWeightKg(weight: number): string {
  if (!Number.isFinite(weight) || weight <= 0) return '0';
  return Number.isInteger(weight) ? String(weight) : String(Number(weight.toFixed(2)));
}

export function normalizePersonalRecords(saved: unknown): PersonalRecordsMap {
  if (!saved || typeof saved !== 'object') return {};
  const result: PersonalRecordsMap = {};
  for (const [exerciseId, raw] of Object.entries(saved as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Partial<PersonalRecord>;
    if (typeof rec.bestWeight !== 'number' || !Number.isFinite(rec.bestWeight) || rec.bestWeight <= 0) {
      continue;
    }
    result[exerciseId] = {
      bestWeight: Math.round(rec.bestWeight * 100) / 100,
      bestReps: typeof rec.bestReps === 'string' ? rec.bestReps : '',
      previousBestWeight:
        typeof rec.previousBestWeight === 'number' &&
        Number.isFinite(rec.previousBestWeight) &&
        rec.previousBestWeight >= 0
          ? Math.round(rec.previousBestWeight * 100) / 100
          : 0,
      achievedAt:
        typeof rec.achievedAt === 'number' && Number.isFinite(rec.achievedAt)
          ? rec.achievedAt
          : Date.now(),
    };
  }
  return result;
}

export interface PrEvaluationResult {
  nextRecords: PersonalRecordsMap;
  updated: boolean;
  surpassedPrevious: boolean;
  newWeight: number;
  previousWeight: number;
  deltaKg: number;
}

/**
 * Evaluates a completed set weight against an exercise's Personal Record.
 * - First positive weight establishes the initial baseline record (surpassedPrevious = false).
 * - Any strictly higher weight updates the PR and flags surpassedPrevious = true.
 */
export function evaluatePersonalRecord(
  records: PersonalRecordsMap,
  exerciseId: string,
  rawWeight: string,
  rawReps: string,
  now: number = Date.now(),
): PrEvaluationResult {
  const weight = parseWeightKg(rawWeight);
  const existing = records[exerciseId];
  const prevWeight = existing?.bestWeight ?? 0;

  if (weight <= 0 || weight <= prevWeight) {
    return {
      nextRecords: records,
      updated: false,
      surpassedPrevious: false,
      newWeight: prevWeight,
      previousWeight: prevWeight,
      deltaKg: 0,
    };
  }

  const surpassedPrevious = prevWeight > 0;
  const deltaKg = surpassedPrevious ? Math.round((weight - prevWeight) * 100) / 100 : 0;

  return {
    nextRecords: {
      ...records,
      [exerciseId]: {
        bestWeight: weight,
        bestReps: rawReps.trim(),
        previousBestWeight: prevWeight,
        achievedAt: now,
      },
    },
    updated: true,
    surpassedPrevious,
    newWeight: weight,
    previousWeight: prevWeight,
    deltaKg,
  };
}

export function clearDayPrHighlights(
  sessionPrBroken: Record<string, boolean>,
  day: WorkoutDay,
): Record<string, boolean> {
  const next = { ...sessionPrBroken };
  for (const ex of day.exercises) {
    delete next[ex.id];
  }
  return next;
}
