import { engine, type Analysis, type Limits } from "./engine";
import { applyUci, classifyLoss, gamePhase, winPct, type MoveClass, type Color } from "./chessUtil";
import type { GameReviewSummary } from "./types";

export interface PlyInput {
  uci: string;
  san: string;
  fenBefore: string;
  fenAfter: string;
}

export interface PlyReview {
  index: number;
  color: Color;
  san: string;
  uci: string;
  fenBefore: string;
  evalBefore: number;
  evalAfter: number;
  best: string | null;
  bestSan: string | null;
  cls: MoveClass;
  loss: number;
  phase: string;
  mateBefore?: number;
  mateAfter?: number;
}

export function moverLoss(cpBefore: number, cpAfter: number, color: Color): number {
  const b = winPct(cpBefore);
  const a = winPct(cpAfter);
  return Math.max(0, color === "w" ? b - a : a - b);
}

export function reviewFromAnalyses(plies: PlyInput[], analyses: Analysis[]): PlyReview[] {
  return plies.map((p, i) => {
    const color: Color = p.fenBefore.split(" ")[1] === "w" ? "w" : "b";
    const before = analyses[i];
    const after = analyses[i + 1];
    const loss = moverLoss(before.cp, after.cp, color);
    const isBest = before.best === p.uci;
    const bestSan = before.best ? (applyUci(p.fenBefore, before.best)?.move.san ?? null) : null;
    return {
      index: i,
      color,
      san: p.san,
      uci: p.uci,
      fenBefore: p.fenBefore,
      evalBefore: before.cp,
      evalAfter: after.cp,
      best: before.best,
      bestSan,
      cls: classifyLoss(loss, isBest),
      loss,
      phase: gamePhase(p.fenBefore),
      mateBefore: before.mate,
      mateAfter: after.mate,
    };
  });
}

const cache = new Map<string, Analysis>();

/** Analiza todas las posiciones de la partida secuencialmente. Devuelve null si se cancela. */
export async function analyzeGame(
  plies: PlyInput[],
  startFen: string,
  onProgress: (done: number, total: number) => void,
  limits: Limits = engine.reviewLimits(),
  isCancelled: () => boolean = () => false
): Promise<PlyReview[] | null> {
  const fens = [startFen, ...plies.map((p) => p.fenAfter)];
  const out: Analysis[] = [];
  await engine.init();
  for (let i = 0; i < fens.length; i++) {
    if (isCancelled()) return null;
    const key = `${engine.kind}|${limits.depth}|${fens[i]}`;
    let a = cache.get(key) ?? null;
    if (!a) {
      a = await engine.analyze(fens[i], limits);
      if (!a) return null;
      cache.set(key, a);
    }
    out.push(a);
    onProgress(i + 1, fens.length);
  }
  return reviewFromAnalyses(plies, out);
}

export function summarize(reviews: PlyReview[]): GameReviewSummary {
  const counts = {} as GameReviewSummary["counts"];
  (["best", "good", "inaccuracy", "mistake", "blunder"] as MoveClass[]).forEach((c) => (counts[c] = { w: 0, b: 0 }));
  const phaseErrors: Record<string, number> = {};
  const sum = { w: 0, b: 0 };
  const n = { w: 0, b: 0 };
  for (const r of reviews) {
    counts[r.cls][r.color]++;
    sum[r.color] += Math.max(0, 100 - r.loss * 2.5);
    n[r.color]++;
    if (r.cls === "mistake" || r.cls === "blunder") phaseErrors[r.phase] = (phaseErrors[r.phase] ?? 0) + 1;
  }
  return {
    acc: { w: n.w ? Math.round(sum.w / n.w) : 0, b: n.b ? Math.round(sum.b / n.b) : 0 },
    counts,
    phaseErrors,
  };
}
