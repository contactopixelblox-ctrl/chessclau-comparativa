import type { AcademyProgress } from "./types";

export const initialProgress: AcademyProgress = {
  xp: 0,
  streak: 0,
  lastActiveDate: null,
  dailyXp: {},
  completedLessons: [],
  completedCourses: [],
  completedPuzzles: [],
  puzzleStats: { attempts: 0, solved: 0, byTheme: {} },
  reviewCards: [],
  settings: {
    theme: "light",
    sound: true,
    vibration: false,
    textSize: "normal",
    dailyGoal: 60,
    engineProfile: "equilibrado",
  },
};

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysBetween(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

export function awardXp(progress: AcademyProgress, amount: number, now = new Date()): AcademyProgress {
  const today = localDateKey(now);
  const last = progress.lastActiveDate;
  const nextStreak = !last ? 1 : last === today ? progress.streak : daysBetween(last, today) === 1 ? progress.streak + 1 : 1;

  return {
    ...progress,
    xp: progress.xp + amount,
    streak: nextStreak,
    lastActiveDate: today,
    dailyXp: { ...progress.dailyXp, [today]: (progress.dailyXp[today] ?? 0) + amount },
  };
}

export function markLessonComplete(
  progress: AcademyProgress,
  lessonId: string,
  now = new Date(),
): AcademyProgress {
  if (progress.completedLessons.includes(lessonId)) return progress;
  const withXp = awardXp(progress, 12, now);
  return { ...withXp, completedLessons: [...withXp.completedLessons, lessonId] };
}

export function recordPuzzleAttempt(
  progress: AcademyProgress,
  puzzleId: string,
  theme: string,
  solved: boolean,
  now = new Date(),
): AcademyProgress {
  const themeStats = progress.puzzleStats.byTheme[theme] ?? { attempts: 0, solved: 0 };
  const isFirstSolve = solved && !progress.completedPuzzles.includes(puzzleId);
  const base = isFirstSolve ? awardXp(progress, 10, now) : progress;

  return {
    ...base,
    completedPuzzles: isFirstSolve ? [...base.completedPuzzles, puzzleId] : base.completedPuzzles,
    puzzleStats: {
      attempts: progress.puzzleStats.attempts + 1,
      solved: progress.puzzleStats.solved + (solved ? 1 : 0),
      byTheme: {
        ...progress.puzzleStats.byTheme,
        [theme]: {
          attempts: themeStats.attempts + 1,
          solved: themeStats.solved + (solved ? 1 : 0),
        },
      },
    },
  };
}

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

export function xpToNextLevel(xp: number): { current: number; next: number; progress: number } {
  const level = levelForXp(xp);
  const lower = (level - 1) ** 2 * 100;
  const upper = level ** 2 * 100;
  return { current: level, next: upper, progress: Math.min(100, ((xp - lower) / (upper - lower)) * 100) };
}