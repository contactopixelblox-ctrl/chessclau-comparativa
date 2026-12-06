/** Paso de datos entre pantallas (sin backend ni estado de ruta complejo). */
export interface PlayFrom {
  fen: string;
  side: "w" | "b";
  title: string;
  endgameId?: string;
  goal?: string;
}
export const handoff: { playFrom?: PlayFrom; analyze?: { pgn: string; gameId?: string } } = {};

export function go(path: string) {
  location.hash = path;
}
