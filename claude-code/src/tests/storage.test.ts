import { describe, expect, it } from "vitest";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { defaultState } from "@/lib/types";
import { getState, setState, importBackup, exportBackup, resetAll, loadState } from "@/lib/store";

describe("copia de seguridad", () => {
  it("exporta e importa sin pérdida", () => {
    const s = defaultState();
    s.progress.xp = 123;
    s.attempts.push({ t: 1, kind: "puzzle", key: "horquilla", ok: true });
    const back = parseBackup(serializeBackup(s));
    expect(back.progress.xp).toBe(123);
    expect(back.attempts).toHaveLength(1);
  });
  it("fusiona copias antiguas con los valores por defecto", () => {
    const old = JSON.stringify({ app: "chess-clau", version: 1, data: { progress: { xp: 5 } } });
    const s = parseBackup(old);
    expect(s.progress.xp).toBe(5);
    expect(s.progress.counters.puzzles).toBe(0);
    expect(s.settings.dailyGoal).toBe(30);
  });
  it("rechaza archivos que no son de la app", () => {
    expect(() => parseBackup("no json")).toThrow(/JSON/);
    expect(() => parseBackup(JSON.stringify({ hola: 1 }))).toThrow(/Chess Clau/);
    expect(() => parseBackup(JSON.stringify({ app: "chess-clau", version: 99, data: {} }))).toThrow(/versión/);
  });
});

describe("almacén en memoria (sin IndexedDB)", () => {
  it("carga el estado por defecto y permite guardar y recuperar", async () => {
    await loadState();
    setState((s) => ({ ...s, progress: { ...s.progress, xp: 77 } }));
    const dump = exportBackup();
    resetAll();
    expect(getState().progress.xp).toBe(0);
    importBackup(dump);
    expect(getState().progress.xp).toBe(77);
  });
});
