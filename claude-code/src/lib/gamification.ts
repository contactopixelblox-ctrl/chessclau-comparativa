import type { Progress, State } from "./types";

/** Las recompensas dependen de aprender: aciertos, repasos, lecciones. Abrir la app no da XP. */
export const XP = {
  puzzleFirst: 10,
  puzzleSolvedAgain: 0,
  review: 5,
  lesson: 20,
  lessonPerfectBonus: 10,
  exam: 40,
  placement: 25,
  gameWin: 20,
  gameDraw: 12,
  gameLoss: 8,
  analysis: 10,
  openingLine: 8,
  endgame: 12,
};

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1;
}
export function xpForLevel(level: number): number {
  return 60 * (level - 1) ** 2;
}
export function levelProgress(xp: number): { level: number; into: number; need: number; pct: number } {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const need = xpForLevel(level + 1) - base;
  const into = xp - base;
  return { level, into, need, pct: Math.round((into / need) * 100) };
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function applyXp(p: Progress, amount: number, now = Date.now()): Progress {
  if (amount <= 0) return p;
  const today = dayKey(now);
  const yesterday = dayKey(now - 86_400_000);
  let streak = p.streak;
  if (p.lastDay !== today) streak = p.lastDay === yesterday ? p.streak + 1 : 1;
  return {
    ...p,
    xp: p.xp + amount,
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastDay: today,
    dayXp: { ...p.dayXp, [today]: (p.dayXp[today] ?? 0) + amount },
  };
}

/** Racha vigente hoy (si pasó más de un día sin aprender, vale 0). */
export function currentStreak(p: Progress, now = Date.now()): number {
  if (!p.lastDay) return 0;
  return p.lastDay === dayKey(now) || p.lastDay === dayKey(now - 86_400_000) ? p.streak : 0;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  test: (s: State) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-lesson", title: "Primer paso", desc: "Completa tu primera lección", icon: "📘", test: (s) => s.progress.counters.lessons >= 1 },
  { id: "five-lessons", title: "Estudiante constante", desc: "Completa 5 lecciones", icon: "🎓", test: (s) => s.progress.counters.lessons >= 5 },
  { id: "first-puzzle", title: "Ojo táctico", desc: "Resuelve tu primer puzzle", icon: "🧩", test: (s) => s.progress.counters.puzzles >= 1 },
  { id: "ten-puzzles", title: "Cazador de tácticas", desc: "Resuelve 10 puzzles", icon: "🎯", test: (s) => s.progress.counters.puzzles >= 10 },
  { id: "first-review", title: "Memoria activa", desc: "Haz tu primer repaso espaciado", icon: "🔁", test: (s) => s.progress.counters.reviews >= 1 },
  { id: "twenty-reviews", title: "Memoria de elefante", desc: "Haz 20 repasos", icon: "🐘", test: (s) => s.progress.counters.reviews >= 20 },
  { id: "first-win", title: "Primera victoria", desc: "Gana una partida a un bot", icon: "🏆", test: (s) => s.progress.counters.wins >= 1 },
  { id: "analyst", title: "Analista", desc: "Revisa una partida con el motor", icon: "🔍", test: (s) => s.progress.counters.analyses >= 1 },
  { id: "streak-3", title: "Racha de 3 días", desc: "Aprende 3 días seguidos", icon: "🔥", test: (s) => s.progress.bestStreak >= 3 },
  { id: "streak-7", title: "Semana de hierro", desc: "Aprende 7 días seguidos", icon: "⚡", test: (s) => s.progress.bestStreak >= 7 },
  { id: "level-5", title: "Nivel 5", desc: "Alcanza el nivel 5", icon: "⭐", test: (s) => levelFromXp(s.progress.xp) >= 5 },
  { id: "opening-buff", title: "Repertorio vivo", desc: "Practica 5 líneas de apertura", icon: "📖", test: (s) => s.progress.counters.openings >= 5 },
];

export function newAchievements(s: State): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !s.progress.achievements.includes(a.id) && a.test(s));
}
