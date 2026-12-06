import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { applyUci, classifyLoss, describeResult, gamePhase, winPct } from "@/lib/chessUtil";

describe("reglas de ajedrez (chess.js)", () => {
  it("permite el enroque corto y largo", () => {
    const g = new Chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    expect(g.move("O-O").san).toBe("O-O");
    expect(g.move("O-O-O").san).toBe("O-O-O");
    expect(g.get("g1")?.type).toBe("k");
    expect(g.get("c8")?.type).toBe("k");
  });
  it("no permite enrocar pasando por casilla atacada", () => {
    const g = new Chess("4k3/8/8/8/8/8/5r2/4K2R w K - 0 1");
    expect(() => g.move("O-O")).toThrow();
  });
  it("captura al paso", () => {
    const g = new Chess("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    const m = g.move("exd6");
    expect(m.flags).toContain("e");
    expect(g.get("d5")).toBeFalsy();
  });
  it("promoción a dama y a caballo", () => {
    const r = applyUci("8/P6k/8/8/8/8/8/K7 w - - 0 1", "a7a8q");
    expect(r?.move.promotion).toBe("q");
    expect(applyUci("8/P6k/8/8/8/8/8/K7 w - - 0 1", "a7a8n")?.move.promotion).toBe("n");
  });
  it("detecta jaque mate (mate del loco)", () => {
    const g = new Chess();
    ["f3", "e5", "g4", "Qh4#"].forEach((m) => g.move(m));
    expect(g.isCheckmate()).toBe(true);
    expect(describeResult(g)).toContain("Ganan las negras");
  });
  it("detecta tablas: ahogado, material insuficiente, triple repetición", () => {
    expect(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").isStalemate()).toBe(true);
    expect(new Chess("8/8/8/4k3/8/8/8/4K3 w - - 0 1").isInsufficientMaterial()).toBe(true);
    const g = new Chess();
    for (let i = 0; i < 2; i++) ["Nf3", "Nf6", "Ng1", "Ng8"].forEach((m) => g.move(m));
    expect(g.isThreefoldRepetition()).toBe(true);
  });
  it("rechaza jugadas ilegales con applyUci", () => {
    expect(applyUci("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "e2e5")).toBeNull();
  });
});

describe("utilidades", () => {
  it("winPct es simétrica y monótona", () => {
    expect(winPct(0)).toBeCloseTo(50, 5);
    expect(winPct(300)).toBeGreaterThan(winPct(100));
    expect(winPct(200) + winPct(-200)).toBeCloseTo(100, 5);
  });
  it("clasifica jugadas por pérdida de probabilidad", () => {
    expect(classifyLoss(0, true)).toBe("best");
    expect(classifyLoss(3, false)).toBe("good");
    expect(classifyLoss(8, false)).toBe("inaccuracy");
    expect(classifyLoss(15, false)).toBe("mistake");
    expect(classifyLoss(40, false)).toBe("blunder");
  });
  it("detecta la fase de la partida", () => {
    expect(gamePhase("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe("apertura");
    expect(gamePhase("8/8/4k3/8/8/4K3/4P3/8 w - - 0 40")).toBe("final");
  });
});
