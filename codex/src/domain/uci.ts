export interface EngineLine {
  cp: number;
  mate: number | null;
  bestMove: string | null;
}

export function parseEngineLine(info: string, bestMoveLine = ""): EngineLine | null {
  const score = info.match(/\bscore (cp|mate) (-?\d+)/);
  const move = bestMoveLine.match(/\bbestmove ([a-h][1-8][a-h][1-8][qrbn]?|0000)/);
  if (!score && !move) return null;
  const type = score?.[1];
  const value = Number(score?.[2] ?? 0);
  return {
    cp: type === "mate" ? Math.sign(value || 1) * 10000 : value,
    mate: type === "mate" ? value : null,
    bestMove: move?.[1] && move[1] !== "0000" ? move[1] : null,
  };
}

export function scoreForWhite(cp: number, fen: string): number {
  return (fen.split(" ")[1] === "b" ? -cp : cp) / 100;
}