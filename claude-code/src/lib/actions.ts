import { getState, setState } from "./store";
import { applyXp, newAchievements, XP } from "./gamification";
import { newCard, reviewCard, type CardKind } from "./srs";
import type { Attempt, Level, SavedGame, Settings, State } from "./types";

/** Avisos efímeros (toasts). */
type ToastFn = (msg: string, tone?: "ok" | "info") => void;
let toastFn: ToastFn = () => {};
export function setToaster(fn: ToastFn) {
  toastFn = fn;
}
export const toast: ToastFn = (m, t) => toastFn(m, t);

function withAchievements(s: State): State {
  const fresh = newAchievements(s);
  if (!fresh.length) return s;
  fresh.forEach((a) => toast(`Logro: ${a.icon} ${a.title}`, "ok"));
  return { ...s, progress: { ...s.progress, achievements: [...s.progress.achievements, ...fresh.map((a) => a.id)] } };
}

export function awardXp(amount: number, label?: string) {
  if (amount <= 0) return;
  setState((s) => withAchievements({ ...s, progress: applyXp(s.progress, amount) }));
  if (label) toast(`+${amount} XP · ${label}`, "ok");
}

function bump(key: keyof State["progress"]["counters"], by = 1) {
  setState((s) => withAchievements({ ...s, progress: { ...s.progress, counters: { ...s.progress.counters, [key]: s.progress.counters[key] + by } } }));
}

export function recordAttempt(a: Omit<Attempt, "t">) {
  setState((s) => ({ ...s, attempts: [...s.attempts, { ...a, t: Date.now() }].slice(-1500) }));
}

export function gradeCard(id: string, kind: CardKind, quality: number) {
  setState((s) => {
    const card = s.srs[id] ?? newCard(id, kind);
    return { ...s, srs: { ...s.srs, [id]: reviewCard(card, quality) } };
  });
}

export function ensureCard(id: string, kind: CardKind) {
  if (getState().srs[id]) return;
  setState((s) => ({ ...s, srs: { ...s.srs, [id]: newCard(id, kind) } }));
}

/** Resultado de un puzzle: XP completo solo la primera vez que se resuelve; luego solo vía repaso. */
export function finishPuzzle(id: string, theme: string, ok: boolean, mistakes: number, hinted: boolean, quality: number, isReview: boolean) {
  const first = !getState().srs[id];
  recordAttempt({ kind: "puzzle", key: theme, ok: ok && mistakes === 0 });
  gradeCard(id, "puzzle", quality);
  if (!ok) return;
  if (isReview) {
    bump("reviews");
    awardXp(XP.review, "Repaso");
  } else if (first) {
    bump("puzzles");
    awardXp(hinted ? Math.round(XP.puzzleFirst / 2) : XP.puzzleFirst, "Puzzle resuelto");
  }
}

export function finishReview(kind: CardKind, id: string, key: string, ok: boolean, quality: number) {
  recordAttempt({ kind: kind === "opening" ? "opening" : "concept", key, ok });
  gradeCard(id, kind, quality);
  if (ok) {
    bump("reviews");
    awardXp(XP.review, "Repaso");
  }
}

export function finishOpeningLine(id: string, openingName: string, ok: boolean, quality: number) {
  const first = !getState().srs[id];
  recordAttempt({ kind: "opening", key: openingName, ok });
  gradeCard(id, "opening", quality);
  if (ok) {
    bump("openings");
    if (first) awardXp(XP.openingLine, "Línea practicada");
  }
}

export function completeLesson(id: string, score: number, isExam: boolean) {
  const prev = getState().progress.lessons[id];
  setState((s) => ({ ...s, progress: { ...s.progress, lessons: { ...s.progress.lessons, [id]: { score: Math.max(score, prev?.score ?? 0), at: Date.now() } } } }));
  if (!prev) {
    bump("lessons");
    awardXp((isExam ? XP.exam : XP.lesson) + (score === 100 ? XP.lessonPerfectBonus : 0), isExam ? "Evaluación superada" : "Lección completada");
  }
}

export function setPlacement(level: Level) {
  const had = getState().progress.placement;
  setState((s) => ({ ...s, progress: { ...s.progress, placement: { level, at: Date.now() } } }));
  if (!had) awardXp(XP.placement, "Examen de nivel");
}

export function finishGame(outcome: "win" | "draw" | "loss", key: string) {
  bump("games");
  if (outcome === "win") bump("wins");
  recordAttempt({ kind: "game", key, ok: outcome === "win" });
  awardXp(outcome === "win" ? XP.gameWin : outcome === "draw" ? XP.gameDraw : XP.gameLoss, "Partida terminada");
}

export function finishEndgame(id: string, name: string, ok: boolean) {
  recordAttempt({ kind: "endgame", key: name, ok });
  if (ok && !getState().srs[id]) {
    awardXp(XP.endgame, "Final dominado");
    gradeCard(id, "concept", 5);
  } else if (ok) gradeCard(id, "concept", 5);
}

export function analysisDone() {
  bump("analyses");
  awardXp(XP.analysis, "Partida revisada");
}

export function saveGame(g: SavedGame) {
  setState((s) => ({ ...s, games: [g, ...s.games.filter((x) => x.id !== g.id)].slice(0, 60) }));
}

export function deleteGame(id: string) {
  setState((s) => ({ ...s, games: s.games.filter((g) => g.id !== id) }));
}

export function updateSettings(p: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));
}
