import { describe, expect, it } from "vitest";
import { search } from "@/lib/engineCore";
import { moverLoss, reviewFromAnalyses, summarize } from "@/lib/review";
import { applyUci } from "@/lib/chessUtil";
import puzzles from "@/content/puzzles.json";

describe("motor de respaldo", () => {
  it("encuentra mate en 1", () => {
    const r = search("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", { depth: 2 });
    expect(r.best).toBe("a1a8");
    expect(r.mate).toBe(1);
  });
  it("captura una pieza sin defensa", () => {
    const r = search("4k3/pp6/8/2b5/8/B7/PP6/4K3 w - - 0 1", { depth: 2 });
    expect(r.best).toBe("a3c5");
    expect(r.cp).toBeGreaterThan(200);
  });
  it("evalúa desde el punto de vista de blancas aunque muevan negras", () => {
    const r = search("rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2", { depth: 2 });
    expect(r.best).toBe("d8h4");
    expect(r.mate).toBeLessThan(0);
  });
  it("resuelve los puzzles de mate en 1 del contenido", () => {
    for (const p of puzzles.filter((x) => x.themes.includes("mate-en-1"))) {
      expect(search(p.fen, { depth: 2 }).best, p.id).toBe(p.solution[0]);
    }
  });
  it("respeta el límite de tiempo", () => {
    const t = Date.now();
    search("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", { depth: 12, movetime: 300 });
    expect(Date.now() - t).toBeLessThan(1500);
  });
});

describe("revisión de partida", () => {
  it("calcula la pérdida desde el punto de vista de quien mueve", () => {
    expect(moverLoss(200, -200, "w")).toBeGreaterThan(30);
    expect(moverLoss(-200, 200, "b")).toBeGreaterThan(30);
    expect(moverLoss(100, 400, "w")).toBe(0);
  });
  it("clasifica y resume", () => {
    const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const a = applyUci(start, "e2e4")!;
    const b = applyUci(a.fen, "e7e5")!;
    const plies = [
      { uci: "e2e4", san: "e4", fenBefore: start, fenAfter: a.fen },
      { uci: "e7e5", san: "e5", fenBefore: a.fen, fenAfter: b.fen },
    ];
    const analyses = [
      { best: "e2e4", cp: 20, pv: [], depth: 10 },
      { best: "c7c5", cp: 20, pv: [], depth: 10 },
      { best: "g1f3", cp: 900, pv: [], depth: 10 }, // tras ...e5 las blancas ganan: blunder negro
    ];
    const rv = reviewFromAnalyses(plies, analyses);
    expect(rv[0].cls).toBe("best");
    expect(rv[1].cls).toBe("blunder");
    const sum = summarize(rv);
    expect(sum.counts.blunder.b).toBe(1);
    expect(sum.acc.w).toBeGreaterThan(sum.acc.b);
  });
});
