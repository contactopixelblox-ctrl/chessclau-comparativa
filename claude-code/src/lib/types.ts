import type { PerfProfile } from "./engine";
import type { Card } from "./srs";
import type { MoveClass } from "./chessUtil";

export interface Settings {
  theme: "auto" | "light" | "dark";
  sound: boolean;
  vibrate: boolean;
  profile: PerfProfile;
  coords: boolean;
  dailyGoal: number;
}

export type Level = "principiante" | "intermedio" | "avanzado";

export interface Progress {
  xp: number;
  streak: number;
  bestStreak: number;
  lastDay: string | null;
  dayXp: Record<string, number>;
  achievements: string[];
  lessons: Record<string, { score: number; at: number }>;
  placement?: { level: Level; at: number };
  counters: { puzzles: number; reviews: number; games: number; wins: number; analyses: number; lessons: number; openings: number };
}

export interface Attempt {
  t: number;
  kind: "puzzle" | "lesson" | "opening" | "concept" | "endgame" | "game";
  key: string;
  ok: boolean;
}

export interface GameReviewSummary {
  acc: { w: number; b: number };
  counts: Record<MoveClass, { w: number; b: number }>;
  phaseErrors: Record<string, number>;
}

export interface SavedGame {
  id: string;
  at: number;
  pgn: string;
  white: string;
  black: string;
  result: string;
  review?: GameReviewSummary;
}

export interface State {
  settings: Settings;
  progress: Progress;
  srs: Record<string, Card>;
  attempts: Attempt[];
  games: SavedGame[];
}

export function defaultState(): State {
  return {
    settings: { theme: "auto", sound: true, vibrate: true, profile: "equilibrado", coords: true, dailyGoal: 30 },
    progress: {
      xp: 0,
      streak: 0,
      bestStreak: 0,
      lastDay: null,
      dayXp: {},
      achievements: [],
      lessons: {},
      counters: { puzzles: 0, reviews: 0, games: 0, wins: 0, analyses: 0, lessons: 0, openings: 0 },
    },
    srs: {},
    attempts: [],
    games: [],
  };
}
