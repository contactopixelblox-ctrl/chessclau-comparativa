import { defaultState, type State } from "./types";

export const BACKUP_APP = "chess-clau";
export const BACKUP_VERSION = 1;

export function serializeBackup(state: State, now = Date.now()): string {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date(now).toISOString(), data: state }, null, 2);
}

/** Valida y fusiona con los valores por defecto (tolera copias de versiones anteriores). */
export function parseBackup(text: string): State {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("El archivo no es un JSON válido.");
  }
  const obj = raw as { app?: string; version?: number; data?: Partial<State> };
  if (!obj || obj.app !== BACKUP_APP || !obj.data) throw new Error("No parece una copia de seguridad de Chess Clau.");
  if ((obj.version ?? 0) > BACKUP_VERSION) throw new Error("La copia es de una versión más nueva de la app.");
  const d = defaultState();
  const data = obj.data;
  return {
    settings: { ...d.settings, ...(data.settings ?? {}) },
    progress: {
      ...d.progress,
      ...(data.progress ?? {}),
      counters: { ...d.progress.counters, ...(data.progress?.counters ?? {}) },
    },
    srs: data.srs ?? {},
    attempts: Array.isArray(data.attempts) ? data.attempts : [],
    games: Array.isArray(data.games) ? data.games : [],
  };
}
