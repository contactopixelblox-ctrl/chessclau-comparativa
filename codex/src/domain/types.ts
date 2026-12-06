export type AppSection = "learn" | "practice" | "play" | "analyze" | "profile";

export type ThemeMode = "light" | "dark";

export interface AppSettings {
  theme: ThemeMode;
  sound: boolean;
  vibration: boolean;
  textSize: "normal" | "large";
  dailyGoal: number;
  engineProfile: "ahorro" | "equilibrado" | "maximo";
}

export interface PuzzleStats {
  attempts: number;
  solved: number;
  byTheme: Record<string, { attempts: number; solved: number }>;
}

export interface ReviewCard {
  id: string;
  repetitions: number;
  interval: number;
  ease: number;
  dueAt: string;
  lastQuality?: number;
}

export interface AcademyProgress {
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  dailyXp: Record<string, number>;
  completedLessons: string[];
  completedCourses: string[];
  completedPuzzles: string[];
  puzzleStats: PuzzleStats;
  reviewCards: ReviewCard[];
  settings: AppSettings;
}

export interface SavedGame {
  id: string;
  pgn: string;
  result: string;
  opponent: string;
  playedAt: string;
  plies: number;
}

export interface BackupFile {
  format: "chess-clau-backup";
  version: 1;
  createdAt: string;
  progress: AcademyProgress;
  games: SavedGame[];
}