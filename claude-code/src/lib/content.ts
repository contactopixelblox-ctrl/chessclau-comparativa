import puzzlesRaw from "@/content/puzzles.json";
import coursesRaw from "@/content/courses.json";
import openingsRaw from "@/content/openings.json";
import endgamesRaw from "@/content/endgames.json";
import type { Level } from "./types";

export interface Puzzle {
  id: string;
  title: string;
  fen: string;
  solution: string[];
  alts?: string[][];
  themes: string[];
  rating: number;
  explain: string;
}
export type Step =
  | { type: "text"; title: string; body: string; fen?: string; arrows?: [string, string][]; marks?: string[] }
  | { type: "quiz"; q: string; options: string[]; answer: number; why: string }
  | {
      type: "move";
      fen: string;
      goal: string;
      solution: string[];
      explain: string;
      wrong?: Record<string, string>;
      mistake?: string;
      arrows?: [string, string][];
    };
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  exam?: boolean;
  steps: Step[];
}
export interface Course {
  id: string;
  level: Level;
  icon: string;
  title: string;
  summary: string;
  lessons: Lesson[];
}
export interface OpeningLine {
  id: string;
  name: string;
  moves: string;
  idea: string;
  trap?: boolean;
}
export interface Opening {
  id: string;
  name: string;
  side: "w" | "b";
  eco: string;
  idea: string;
  plan: string[];
  mistakes: string[];
  lines: OpeningLine[];
}
export interface Endgame {
  id: string;
  name: string;
  fen: string;
  side: "w" | "b";
  goal: string;
  explain: string;
  tips: string[];
}

export const puzzles = puzzlesRaw as Puzzle[];
export const courses = coursesRaw.courses as Course[];
export const placement = coursesRaw.placement as Step[];
export const openings = openingsRaw as Opening[];
export const endgames = endgamesRaw as Endgame[];

export const LEVEL_LABEL: Record<Level, string> = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };

export const THEME_LABEL: Record<string, string> = {
  "mate-en-1": "Mate en 1",
  "mate-en-2": "Mate en 2",
  "mate-ahogado": "Mate ahogado",
  pasillo: "Mate del pasillo",
  horquilla: "Horquilla",
  ensartada: "Ensartada",
  descubierto: "Descubierto",
  "pieza-colgada": "Pieza colgada",
  final: "Finales",
};

export function difficulty(rating: number): 1 | 2 | 3 {
  return rating < 550 ? 1 : rating < 850 ? 2 : 3;
}
export const DIFF_LABEL = { 1: "Fácil", 2: "Media", 3: "Difícil" } as const;

/** Tarjetas de concepto: «lessonId:índice» → paso. */
export function findStep(cardId: string): { step: Step; lesson: Lesson } | null {
  const [lid, idx] = cardId.split(":");
  for (const c of courses) for (const l of c.lessons) if (l.id === lid) return l.steps[Number(idx)] ? { step: l.steps[Number(idx)], lesson: l } : null;
  return null;
}

export function lessonLocation(lessonId: string) {
  for (const c of courses) {
    const i = c.lessons.findIndex((l) => l.id === lessonId);
    if (i >= 0) return { course: c, index: i };
  }
  return null;
}
