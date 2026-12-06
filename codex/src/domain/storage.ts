import { initialProgress } from "./progress";
import type { AcademyProgress, BackupFile, SavedGame } from "./types";

const DB_NAME = "chess-clau-local";
const DB_VERSION = 1;
const FALLBACK_KEY = "chess-clau-progress-v1";
const GAME_KEY = "chess-clau-games-v1";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in globalThis)) {
      reject(new Error("IndexedDB no está disponible"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir la base local"));
  });
}

async function readValue<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("kv", "readonly").objectStore("kv").get(key);
    request.onsuccess = () => {
      db.close();
      resolve(request.result as T | undefined);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

async function writeValue<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("kv", "readwrite");
    transaction.objectStore("kv").put(value, key);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function loadProgress(): Promise<AcademyProgress> {
  try {
    return (await readValue<AcademyProgress>("progress")) ?? initialProgress;
  } catch {
    try {
      const stored = localStorage.getItem(FALLBACK_KEY);
      return stored ? { ...initialProgress, ...JSON.parse(stored) } : initialProgress;
    } catch {
      return initialProgress;
    }
  }
}

export async function saveProgress(progress: AcademyProgress): Promise<void> {
  try {
    await writeValue("progress", progress);
  } catch {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(progress));
  }
}

export async function loadGames(): Promise<SavedGame[]> {
  try {
    return (await readValue<SavedGame[]>("games")) ?? [];
  } catch {
    try {
      return JSON.parse(localStorage.getItem(GAME_KEY) ?? "[]") as SavedGame[];
    } catch {
      return [];
    }
  }
}

export async function saveGame(game: SavedGame): Promise<void> {
  const games = await loadGames();
  const next = [game, ...games.filter((item) => item.id !== game.id)].slice(0, 50);
  try {
    await writeValue("games", next);
  } catch {
    localStorage.setItem(GAME_KEY, JSON.stringify(next));
  }
}

export async function makeBackup(progress: AcademyProgress): Promise<BackupFile> {
  return {
    format: "chess-clau-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    progress,
    games: await loadGames(),
  };
}

export function isValidBackup(value: unknown): value is BackupFile {
  if (!value || typeof value !== "object") return false;
  const backup = value as Partial<BackupFile>;
  return (
    backup.format === "chess-clau-backup" &&
    backup.version === 1 &&
    !!backup.progress &&
    typeof backup.progress.xp === "number" &&
    Array.isArray(backup.progress.completedLessons) &&
    Array.isArray(backup.games)
  );
}

export async function restoreBackup(backup: BackupFile): Promise<void> {
  await saveProgress({ ...initialProgress, ...backup.progress });
  try {
    await writeValue("games", backup.games);
  } catch {
    localStorage.setItem(GAME_KEY, JSON.stringify(backup.games));
  }
}