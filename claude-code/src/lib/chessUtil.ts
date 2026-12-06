import { Chess, type Move } from "chess.js";

export type Color = "w" | "b";
export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function parseUci(uci: string): { from: string; to: string; promotion?: string } {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
}

export function moveToUci(m: { from: string; to: string; promotion?: string }): string {
  return m.from + m.to + (m.promotion ?? "");
}

/** Juega un UCI sobre una copia del FEN. Devuelve null si es ilegal. */
export function applyUci(fen: string, uci: string): { fen: string; move: Move } | null {
  try {
    const g = new Chess(fen);
    const move = g.move(parseUci(uci));
    return { fen: g.fen(), move };
  } catch {
    return null;
  }
}

export function uciToSan(fen: string, uci: string): string {
  return applyUci(fen, uci)?.move.san ?? uci;
}

/** Probabilidad de ganar (0–100) a partir de centipeones desde el punto de vista de blancas. */
export function winPct(cp: number): number {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

export type MoveClass = "best" | "good" | "inaccuracy" | "mistake" | "blunder";

export const CLASS_LABEL: Record<MoveClass, string> = {
  best: "Mejor jugada",
  good: "Buena",
  inaccuracy: "Imprecisión",
  mistake: "Error",
  blunder: "Blunder",
};

export const CLASS_SYMBOL: Record<MoveClass, string> = {
  best: "★",
  good: "✓",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

/** Clasifica según la pérdida de probabilidad de ganar (puntos porcentuales) del jugador que movió. */
export function classifyLoss(loss: number, isEngineBest: boolean): MoveClass {
  if (isEngineBest || loss <= 1.5) return "best";
  if (loss <= 5) return "good";
  if (loss <= 10) return "inaccuracy";
  if (loss <= 20) return "mistake";
  return "blunder";
}

export function gamePhase(fen: string): "apertura" | "medio juego" | "final" {
  const g = new Chess(fen);
  let material = 0;
  for (const row of g.board())
    for (const p of row) {
      if (!p) continue;
      material += { p: 0, n: 3, b: 3, r: 5, q: 9, k: 0 }[p.type];
    }
  const fullmove = Number(fen.split(" ")[5] ?? 1);
  if (material <= 20) return "final";
  if (fullmove <= 10) return "apertura";
  return "medio juego";
}

export const PIECE_NAME: Record<string, string> = {
  p: "peón",
  n: "caballo",
  b: "alfil",
  r: "torre",
  q: "dama",
  k: "rey",
};

export function describeResult(g: Chess): string | null {
  if (g.isCheckmate()) return g.turn() === "w" ? "Jaque mate. Ganan las negras." : "Jaque mate. Ganan las blancas.";
  if (g.isStalemate()) return "Tablas por rey ahogado.";
  if (g.isInsufficientMaterial()) return "Tablas por material insuficiente.";
  if (g.isThreefoldRepetition()) return "Tablas por triple repetición.";
  if (g.isDraw()) return "Tablas (regla de los 50 movimientos).";
  return null;
}
