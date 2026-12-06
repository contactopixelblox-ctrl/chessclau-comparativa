import { beforeEach, describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import "fake-indexeddb/auto";
import { initialProgress, awardXp, levelForXp, markLessonComplete, recordPuzzleAttempt } from "./progress";
import { isReviewDue, scheduleReview } from "./srs";
import { isValidBackup, loadProgress, makeBackup, restoreBackup, saveProgress } from "./storage";

describe("reglas de ajedrez con chess.js", () => {
  it("ofrece las veinte jugadas legales iniciales", () => {
    expect(new Chess().moves()).toHaveLength(20);
  });

  it("acepta el enroque cuando el camino es legal", () => {
    const game = new Chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const move = game.move({ from: "e1", to: "g1" });
    expect(move?.san).toBe("O-O");
  });

  it("resuelve una captura al paso", () => {
    const game = new Chess();
    ["e4", "a6", "e5", "d5"].forEach((san) => game.move(san));
    const capture = game.move({ from: "e5", to: "d6" });
    expect(capture?.isEnPassant()).toBe(true);
    expect(game.get("d5")).toBeUndefined();
  });

  it("promociona un peon y detecta mate", () => {
    const promotion = new Chess("7k/P7/8/8/8/8/8/7K w - - 0 1");
    promotion.move({ from: "a7", to: "a8", promotion: "q" });
    expect(promotion.get("a8")?.type).toBe("q");

    const mate = new Chess();
    ["f3", "e5", "g4", "Qh4#"].forEach((san) => mate.move(san));
    expect(mate.isCheckmate()).toBe(true);
  });

  it("detecta repeticion triple como tablas", () => {
    const game = new Chess();
    ["Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8"].forEach((san) => game.move(san));
    expect(game.isThreefoldRepetition()).toBe(true);
    expect(game.isDraw()).toBe(true);
  });

  it("importa y exporta una partida PGN", () => {
    const source = new Chess();
    ["e4", "e5", "Nf3", "Nc6", "Bb5"].forEach((san) => source.move(san));
    const imported = new Chess();
    imported.loadPgn(source.pgn());
    expect(imported.history()).toEqual(source.history());
    expect(imported.pgn()).toContain("Bb5");
  });
});

describe("progreso y repaso", () => {
  it("suma XP una sola vez por leccion y calcula el nivel", () => {
    const now = new Date("2026-06-17T12:00:00");
    const once = markLessonComplete(initialProgress, "lesson-1", now);
    const twice = markLessonComplete(once, "lesson-1", now);
    expect(once.xp).toBe(12);
    expect(twice.xp).toBe(12);
    expect(levelForXp(400)).toBe(3);
  });

  it("mantiene racha por dias consecutivos y registra XP diario", () => {
    const dayOne = awardXp(initialProgress, 12, new Date("2026-06-17T09:00:00"));
    const dayTwo = awardXp(dayOne, 10, new Date("2026-06-18T09:00:00"));
    expect(dayTwo.streak).toBe(2);
    expect(dayTwo.dailyXp["2026-06-18"]).toBe(10);
  });

  it("registra temas y solo recompensa la primera solucion de un puzzle", () => {
    const first = recordPuzzleAttempt(initialProgress, "p-1", "Horquilla", true);
    const retry = recordPuzzleAttempt(first, "p-1", "Horquilla", true);
    expect(first.xp).toBe(10);
    expect(retry.xp).toBe(10);
    expect(retry.puzzleStats.byTheme.Horquilla.solved).toBe(2);
  });

  it("programa intervalos SM-2 simplificados", () => {
    const now = new Date("2026-06-17T10:00:00Z");
    const first = scheduleReview(undefined, 4, now, "mate");
    const second = scheduleReview(first, 5, now, "mate");
    const lapse = scheduleReview(second, 1, now, "mate");
    expect(first.interval).toBe(1);
    expect(second.interval).toBe(6);
    expect(lapse.repetitions).toBe(0);
    expect(isReviewDue(first, new Date("2026-06-18T10:00:00Z"))).toBe(true);
  });
});

describe("persistencia local", () => {
  beforeEach(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("chess-clau-local");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => resolve();
    });
  });

  it("guarda y recupera progreso en IndexedDB y valida copias", async () => {
    const progress = { ...initialProgress, xp: 42, completedLessons: ["start-1"] };
    await saveProgress(progress);
    expect((await loadProgress()).xp).toBe(42);
    const backup = await makeBackup(progress);
    expect(isValidBackup(backup)).toBe(true);
    await restoreBackup(backup);
    expect((await loadProgress()).completedLessons).toEqual(["start-1"]);
    expect(isValidBackup({ version: 2 })).toBe(false);
  });
});