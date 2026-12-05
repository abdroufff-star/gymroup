export type DayId = 'day1' | 'day2' | 'day3' | 'day4' | 'day5';

export interface Exercise {
  id: string;
  dayId: DayId;
  order: number;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  targetMuscle: string;
  tips: [string, string, string];
}

export interface WorkoutDay {
  id: DayId;
  shortLabel: string;
  tabLabel: string;
  title: string;
  muscleFocus: string;
  exercises: Exercise[];
}

export interface SetLog {
  weight: string;
  reps: string;
  completed: boolean;
}

export type ExerciseLogsMap = Record<string, SetLog[]>;

export type YouTubeLinksMap = Record<string, string>;

export interface PersonalRecord {
  bestWeight: number;
  bestReps: string;
  previousBestWeight: number;
  achievedAt: number;
}

export type PersonalRecordsMap = Record<string, PersonalRecord>;

export interface StoredGifRecord {
  exerciseId: string;
  blob: Blob;
  size: number;
  fileName: string;
  updatedAt: number;
}

export interface GifSummaryItem {
  exerciseId: string;
  url: string;
  size: number;
  fileName: string;
  updatedAt: number;
}

export interface RestTimerState {
  exerciseId: string;
  exerciseName: string;
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
}

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface WeeklyScheduleItem {
  dayName: string;
  title: string;
  detail: string;
  isRest: boolean;
  dayId?: DayId;
}
