import { describe, expect, it } from "vitest";
import { addMove, gameFromMoves, mainline, parsePgn, splitGames, writePgn } from "@/lib/pgn";

const SAMPLE = `[Event "Prueba"]
[White "Ana"]
[Black "Beto"]
[Result "1-0"]

1. e4 {El peón al centro} e5 (1... c5 $1 2. Nf3 {Siciliana}) 2. Nf3 Nc6 3. Bb5 a6 1-0`;

describe("PGN", () => {
  it("parsea cabeceras, comentarios, variantes y NAG", () => {
    const g = parsePgn(SAMPLE);
    expect(g.headers.White).toBe("Ana");
    const main = mainline(g.root);
    expect(main.map((n) => n.san)).toEqual(["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"]);
    expect(main[0].comment).toBe("El peón al centro");
    const e4 = main[0];
    expect(e4.children).toHaveLength(2);
    expect(e4.children[1].san).toBe("c5");
    expect(e4.children[1].nags).toEqual([1]);
    expect(e4.children[1].children[0].comment).toBe("Siciliana");
    expect(g.result).toBe("1-0");
  });
  it("exporta y vuelve a importar sin perder información", () => {
    const g = parsePgn(SAMPLE);
    const out = writePgn(g);
    expect(out).toContain("(1... c5 $1 2. Nf3 {Siciliana})");
    const again = parsePgn(out);
    expect(mainline(again.root).map((n) => n.san)).toEqual(mainline(g.root).map((n) => n.san));
    expect(again.root.children[0].children.length).toBe(2);
    expect(writePgn(again)).toBe(out);
  });
  it("añade variantes al jugar otra jugada y reutiliza las existentes", () => {
    const g = gameFromMoves(["e4", "e5"]);
    const e4 = g.root.children[0];
    const alt = addMove(e4, "c5");
    expect(e4.children).toHaveLength(2);
    expect(addMove(e4, "c5")).toBe(alt);
  });
  it("rechaza jugadas ilegales con un mensaje claro", () => {
    expect(() => parsePgn("1. e4 e5 2. Ke4")).toThrow(/ilegal/);
  });
  it("soporta posición inicial por FEN", () => {
    const fen = "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1";
    const g = parsePgn(`[SetUp "1"]\n[FEN "${fen}"]\n\n1. e4 *`);
    expect(g.root.fen).toBe(fen);
    expect(writePgn(g)).toContain(`[FEN "${fen}"]`);
  });
  it("separa varias partidas", () => {
    const two = `[Event "A"]\n\n1. e4 *\n\n[Event "B"]\n\n1. d4 *`;
    expect(splitGames(two)).toHaveLength(2);
  });
});
