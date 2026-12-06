import { describe, expect, it } from "vitest";
import { DAY, dueCards, isDue, newCard, qualityFrom, reviewCard } from "@/lib/srs";
import { applyXp, currentStreak, dayKey, levelFromXp, levelProgress, newAchievements, xpForLevel } from "@/lib/gamification";
import { defaultState } from "@/lib/types";

describe("SRS (SM-2 simplificado)", () => {
  const t0 = 1_700_000_000_000;
  it("crece el intervalo 1 → 3 → más al acertar", () => {
    let c = newCard("a", "puzzle", t0);
    c = reviewCard(c, 5, t0);
    expect(c.interval).toBe(1);
    c = reviewCard(c, 5, t0 + DAY);
    expect(c.interval).toBe(3);
    c = reviewCard(c, 5, t0 + 4 * DAY);
    expect(c.interval).toBeGreaterThan(3);
    expect(c.ease).toBeGreaterThan(2.5);
  });
  it("al fallar reinicia y vuelve pronto", () => {
    let c = reviewCard(reviewCard(newCard("a", "puzzle", t0), 5, t0), 5, t0);
    c = reviewCard(c, 1, t0 + DAY);
    expect(c.reps).toBe(0);
    expect(c.lapses).toBe(1);
    expect(c.due - (t0 + DAY)).toBeLessThan(DAY);
    expect(c.ease).toBeLessThan(2.6);
  });
  it("la facilidad nunca baja de 1.3", () => {
    let c = newCard("a", "concept", t0);
    for (let i = 0; i < 20; i++) c = reviewCard(c, 3, t0);
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
  });
  it("lista las tarjetas vencidas ordenadas", () => {
    const a = reviewCard(newCard("a", "puzzle", t0), 5, t0);
    const b = newCard("b", "puzzle", t0);
    expect(isDue(a, t0)).toBe(false);
    expect(dueCards({ a, b }, t0).map((c) => c.id)).toEqual(["b"]);
    expect(dueCards({ a, b }, t0 + 2 * DAY).map((c) => c.id)).toEqual(["b", "a"]);
  });
  it("calidad según aciertos", () => {
    expect(qualityFrom(true, 0, false)).toBe(5);
    expect(qualityFrom(true, 1, false)).toBe(4);
    expect(qualityFrom(true, 0, true)).toBe(3);
    expect(qualityFrom(false, 0, false)).toBe(1);
  });
});

describe("XP, niveles, rachas y logros", () => {
  const day = new Date(2025, 0, 10, 12).getTime();
  it("niveles crecen con raíz cuadrada", () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(xpForLevel(5))).toBe(5);
    expect(levelProgress(xpForLevel(3) + 10).level).toBe(3);
  });
  it("sumar XP crea la racha; 2 días seguidos la aumenta; un hueco la reinicia", () => {
    let p = defaultState().progress;
    p = applyXp(p, 10, day);
    expect(p.streak).toBe(1);
    p = applyXp(p, 5, day + 1000);
    expect(p.streak).toBe(1);
    expect(p.dayXp[dayKey(day)]).toBe(15);
    p = applyXp(p, 10, day + 86_400_000);
    expect(p.streak).toBe(2);
    p = applyXp(p, 10, day + 4 * 86_400_000);
    expect(p.streak).toBe(1);
    expect(p.bestStreak).toBe(2);
  });
  it("0 XP (solo abrir la app) no cambia nada", () => {
    const p = defaultState().progress;
    expect(applyXp(p, 0, day)).toBe(p);
  });
  it("la racha caduca tras un día sin aprender", () => {
    const p = applyXp(defaultState().progress, 10, day);
    expect(currentStreak(p, day + 86_400_000)).toBe(1);
    expect(currentStreak(p, day + 3 * 86_400_000)).toBe(0);
  });
  it("desbloquea logros por aprender", () => {
    const s = defaultState();
    expect(newAchievements(s)).toHaveLength(0);
    s.progress.counters.puzzles = 1;
    expect(newAchievements(s).map((a) => a.id)).toContain("first-puzzle");
  });
});
