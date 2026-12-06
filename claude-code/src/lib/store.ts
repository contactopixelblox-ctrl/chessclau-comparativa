import { useSyncExternalStore } from "react";
import { defaultState, type State } from "./types";
import { parseBackup, serializeBackup } from "./backup";

/** Persistencia en IndexedDB (clave → valor). Si IndexedDB no está disponible, solo memoria. */
const DB_NAME = "chess-clau";
const STORE = "kv";

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

let dbPromise: Promise<IDBDatabase | null> | undefined;
const db = () => (dbPromise ??= openDb());

export async function kvGet<T>(key: string): Promise<T | undefined> {
  const d = await db();
  if (!d) return undefined;
  return new Promise((resolve) => {
    const r = d.transaction(STORE).objectStore(STORE).get(key);
    r.onsuccess = () => resolve(r.result as T | undefined);
    r.onerror = () => resolve(undefined);
  });
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  const d = await db();
  if (!d) return;
  return new Promise((resolve) => {
    const tx = d.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

let state: State = defaultState();
let loaded = false;
const subs = new Set<() => void>();
const timers: Partial<Record<keyof State, ReturnType<typeof setTimeout>>> = {};

export function getState(): State {
  return state;
}

function persist(key: keyof State) {
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => void kvSet(key, state[key]), 150);
}

export function setState(updater: (s: State) => State) {
  const next = updater(state);
  if (next === state) return;
  for (const k of Object.keys(next) as (keyof State)[]) if (next[k] !== state[k]) persist(k);
  state = next;
  subs.forEach((s) => s());
}

export function replaceState(next: State) {
  const prev = state;
  state = next;
  for (const k of Object.keys(next) as (keyof State)[]) if (next[k] !== prev[k]) void kvSet(k, next[k]);
  subs.forEach((s) => s());
}

export async function loadState(): Promise<void> {
  if (loaded) return;
  const d = defaultState();
  const [settings, progress, srs, attempts, games] = await Promise.all([
    kvGet<State["settings"]>("settings"),
    kvGet<State["progress"]>("progress"),
    kvGet<State["srs"]>("srs"),
    kvGet<State["attempts"]>("attempts"),
    kvGet<State["games"]>("games"),
  ]);
  state = {
    settings: { ...d.settings, ...(settings ?? {}) },
    progress: { ...d.progress, ...(progress ?? {}), counters: { ...d.progress.counters, ...(progress?.counters ?? {}) } },
    srs: srs ?? {},
    attempts: attempts ?? [],
    games: games ?? [],
  };
  loaded = true;
  subs.forEach((s) => s());
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => selector(state)
  );
}

export function exportBackup(): string {
  return serializeBackup(state);
}

export function importBackup(text: string) {
  replaceState(parseBackup(text));
}

export function resetAll() {
  replaceState(defaultState());
}
