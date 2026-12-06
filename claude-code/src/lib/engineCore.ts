/**
 * Motor de respaldo de Chess Clau (alfa-beta + búsqueda de quietud + ordenación MVV-LVA).
 * Se usa cuando Stockfish (WASM) no está disponible. Es mucho más débil que Stockfish (~1500 Elo),
 * pero funciona 100 % offline y viaja dentro del bundle. Código propio, sin dependencias salvo chess.js.
 */
import { Chess, type Move } from "chess.js";

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  /** Ruido aleatorio (centipeones) sumado a cada jugada de la raíz: simula bots débiles. */
  noise?: number;
}
export interface SearchResult {
  best: string | null;
  cp: number; // desde el punto de vista de blancas
  mate?: number; // jugadas hasta el mate (positivo: gana blancas)
  pv: string[];
  depth: number;
}

const MATE = 100000;
const VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

class Timeout extends Error {}

function centerBonus(r: number, f: number): number {
  const dr = Math.min(r, 7 - r);
  const df = Math.min(f, 7 - f);
  return (dr + df) * 6;
}

/** Evaluación desde el punto de vista del bando que mueve. */
export function evaluate(g: Chess): number {
  let score = 0;
  let bishopsW = 0;
  let bishopsB = 0;
  const board = g.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) continue;
      let v = VAL[p.type];
      if (p.type === "n" || p.type === "b") v += centerBonus(r, f);
      else if (p.type === "p") {
        const adv = p.color === "w" ? 6 - r : r - 1; // 0..5
        v += adv * adv * 3 + (f >= 2 && f <= 5 ? 6 : 0);
      } else if (p.type === "k") {
        const home = p.color === "w" ? r === 7 : r === 0;
        v += home ? 12 : -centerBonus(r, f) * 0; // el rey prefiere su fila
        v += home && (f <= 2 || f >= 6) ? 18 : 0;
      }
      if (p.type === "b") p.color === "w" ? bishopsW++ : bishopsB++;
      score += p.color === "w" ? v : -v;
    }
  }
  if (bishopsW >= 2) score += 30;
  if (bishopsB >= 2) score -= 30;
  return g.turn() === "w" ? score : -score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves
    .map((m) => {
      let s = 0;
      if (m.captured) s += 10 * VAL[m.captured] - VAL[m.piece] + 1000;
      if (m.promotion) s += 800;
      if (m.san.includes("+")) s += 60;
      if (m.flags.includes("k") || m.flags.includes("q")) s += 20;
      return { m, s };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

export function search(fen: string, opts: SearchOptions = {}): SearchResult {
  const g = new Chess(fen);
  const maxDepth = opts.depth ?? 3;
  const deadline = opts.movetime ? Date.now() + opts.movetime : Infinity;
  const noise = opts.noise ?? 0;
  let nodes = 0;
  const sign = g.turn() === "w" ? 1 : -1;

  const check = () => {
    if ((++nodes & 255) === 0 && Date.now() > deadline) throw new Timeout();
  };

  function quiesce(alpha: number, beta: number, qd: number): number {
    check();
    const stand = evaluate(g);
    if (qd <= 0) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    const caps = orderMoves(g.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
    for (const m of caps) {
      g.move({ from: m.from, to: m.to, promotion: m.promotion });
      const s = -quiesce(-beta, -alpha, qd - 1);
      g.undo();
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  function negamax(depth: number, alpha: number, beta: number, ply: number): number {
    check();
    const moves = g.moves({ verbose: true });
    if (moves.length === 0) return g.inCheck() ? -MATE + ply : 0;
    if (g.isInsufficientMaterial()) return 0;
    if (depth <= 0) return quiesce(alpha, beta, 5);
    for (const m of orderMoves(moves)) {
      g.move({ from: m.from, to: m.to, promotion: m.promotion });
      const s = -negamax(depth - 1, -beta, -alpha, ply + 1);
      g.undo();
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  const rootMoves = orderMoves(g.moves({ verbose: true }));
  if (rootMoves.length === 0) {
    const cp = g.inCheck() ? -MATE * sign : 0;
    return { best: null, cp: Math.max(-10000, Math.min(10000, cp)), mate: g.inCheck() ? 0 : undefined, pv: [], depth: 0 };
  }

  let bestUci = rootMoves[0].from + rootMoves[0].to + (rootMoves[0].promotion ?? "");
  let bestScore = 0;
  let doneDepth = 0;
  try {
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -Infinity;
      let curBest = bestUci;
      let curScore = -Infinity;
      // La mejor jugada anterior se examina primero.
      const ordered = [...rootMoves].sort(
        (a, b) =>
          Number(b.from + b.to + (b.promotion ?? "") === bestUci) - Number(a.from + a.to + (a.promotion ?? "") === bestUci)
      );
      for (const m of ordered) {
        g.move({ from: m.from, to: m.to, promotion: m.promotion });
        const window = noise > 0 ? -Infinity : alpha;
        let s = -negamax(d - 1, -Infinity, -window, 1);
        g.undo();
        if (noise > 0) s += (Math.random() * 2 - 1) * noise;
        if (s > curScore) {
          curScore = s;
          curBest = m.from + m.to + (m.promotion ?? "");
          alpha = Math.max(alpha, s);
        }
      }
      bestUci = curBest;
      bestScore = curScore;
      doneDepth = d;
      if (Math.abs(bestScore) > MATE - 200) break;
    }
  } catch (e) {
    if (!(e instanceof Timeout)) throw e;
  }

  const white = bestScore * sign;
  const isMate = Math.abs(bestScore) > MATE - 200;
  const mate = isMate ? Math.ceil((MATE - Math.abs(bestScore)) / 2) * (white > 0 ? 1 : -1) : undefined;
  const cp = isMate ? (white > 0 ? 10000 : -10000) - (mate ?? 0) : Math.max(-9000, Math.min(9000, Math.round(white)));
  return { best: bestUci, cp, mate, pv: [bestUci], depth: doneDepth };
}
