import { Chess } from "chess.js";
import type { SearchOptions, SearchResult } from "./engineCore";
import BuiltinWorker from "./builtin.worker?worker&inline";

export type EngineKind = "stockfish" | "builtin" | "none";
export type PerfProfile = "ahorro" | "equilibrado" | "maximo";

export interface Analysis {
  best: string | null;
  cp: number; // punto de vista de blancas
  mate?: number;
  pv: string[];
  depth: number;
}
export interface Limits {
  depth?: number;
  movetime?: number;
  /** Elo aproximado para limitar la fuerza. */
  elo?: number;
}

export const PROFILE_LABEL: Record<PerfProfile, string> = {
  ahorro: "Ahorro (menos batería)",
  equilibrado: "Equilibrado",
  maximo: "Máximo",
};

const SF_PATH = "engine/stockfish-19-lite-single.js";

function terminalAnalysis(fen: string): Analysis | null {
  const g = new Chess(fen);
  if (!g.isGameOver()) return null;
  if (g.isCheckmate()) return { best: null, cp: g.turn() === "w" ? -10000 : 10000, mate: 0, pv: [], depth: 0 };
  return { best: null, cp: 0, pv: [], depth: 0 };
}

class EngineManager {
  kind: EngineKind = "none";
  profile: PerfProfile = "equilibrado";
  private initPromise?: Promise<EngineKind>;
  private sf?: Worker;
  private sfJob?: { fen: string; resolve: (a: Analysis | null) => void; last: Analysis | null };
  private bi?: Worker;
  private biJob?: { id: number; resolve: (a: Analysis | null) => void };
  private biId = 0;
  private chain: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  setProfile(p: PerfProfile) {
    this.profile = p;
    if (this.sf) this.sf.postMessage(`setoption name Hash value ${{ ahorro: 16, equilibrado: 32, maximo: 64 }[p]}`);
  }

  /** Profundidad para revisar partidas según el perfil. */
  reviewLimits(): Limits {
    const sf = this.kind === "stockfish";
    const d = { ahorro: sf ? 9 : 2, equilibrado: sf ? 12 : 3, maximo: sf ? 15 : 4 }[this.profile];
    return { depth: d, movetime: { ahorro: 600, equilibrado: 1500, maximo: 3000 }[this.profile] };
  }

  /** Límites para que juegue un bot de cierto Elo. */
  botLimits(elo: number): Limits {
    const t = { ahorro: 250, equilibrado: 600, maximo: 1200 }[this.profile];
    if (this.kind === "stockfish") {
      return { elo, movetime: t, depth: elo < 800 ? 2 : elo < 1200 ? 6 : elo < 1600 ? 10 : 18 };
    }
    return { elo, movetime: t * 3, depth: elo < 700 ? 1 : elo < 1100 ? 2 : elo < 1600 ? 3 : 4 };
  }

  init(): Promise<EngineKind> {
    if (!this.initPromise) {
      this.initPromise = this.startStockfish().then((ok) => {
        this.kind = ok ? "stockfish" : "builtin";
        this.emit();
        return this.kind;
      });
    }
    return this.initPromise;
  }

  private startStockfish(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof Worker === "undefined" || typeof WebAssembly === "undefined") return resolve(false);
      let done = false;
      let w: Worker;
      const fail = () => {
        if (done) return;
        done = true;
        try {
          w?.terminate();
        } catch {
          /* nada */
        }
        resolve(false);
      };
      try {
        w = new Worker(new URL(SF_PATH, document.baseURI).href);
      } catch {
        return resolve(false);
      }
      const timer = setTimeout(fail, 12000);
      w.onerror = fail;
      w.onmessage = (e) => {
        const line = String(e.data);
        if (line.startsWith("uciok")) {
          w.postMessage("setoption name Threads value 1");
          w.postMessage(`setoption name Hash value ${{ ahorro: 16, equilibrado: 32, maximo: 64 }[this.profile]}`);
          w.postMessage("isready");
        } else if (line.startsWith("readyok") && !done) {
          done = true;
          clearTimeout(timer);
          this.sf = w;
          w.onmessage = (ev) => this.onSf(String(ev.data));
          w.onerror = () => {
            this.sf = undefined;
            this.kind = "builtin";
            this.sfJob?.resolve(null);
            this.sfJob = undefined;
            this.emit();
          };
          resolve(true);
        }
      };
      w.postMessage("uci");
    });
  }

  private stale = 0;

  private onSf(line: string) {
    if (this.stale > 0) {
      // Mensajes de una búsqueda cancelada: se ignoran hasta su 'bestmove'.
      if (line.startsWith("bestmove")) this.stale--;
      return;
    }
    const job = this.sfJob;
    if (!job) return;
    if (line.startsWith("info") && line.includes(" score ") && !line.includes("lowerbound") && !line.includes("upperbound")) {
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const cpm = / score cp (-?\d+)/.exec(line);
      const mm = / score mate (-?\d+)/.exec(line);
      const pv = (/ pv (.+)$/.exec(line)?.[1] ?? "").split(" ").filter(Boolean);
      const white = job.fen.split(" ")[1] === "w" ? 1 : -1;
      let cp = 0;
      let mate: number | undefined;
      if (mm) {
        const n = Number(mm[1]);
        mate = n * white;
        cp = (n > 0 ? 1 : -1) * white * (10000 - Math.abs(n));
      } else if (cpm) cp = Number(cpm[1]) * white;
      job.last = { best: pv[0] ?? null, cp, mate, pv, depth };
    } else if (line.startsWith("bestmove")) {
      const best = line.split(" ")[1];
      this.sfJob = undefined;
      const last = job.last ?? { best: null, cp: 0, pv: [], depth: 0 };
      job.resolve({ ...last, best: best && best !== "(none)" ? best : last.best });
    }
  }

  /** Analiza una posición. Devuelve null si se canceló. Las llamadas se encolan. */
  analyze(fen: string, limits: Limits = {}): Promise<Analysis | null> {
    const term = terminalAnalysis(fen);
    if (term) return Promise.resolve(term);
    const run = async (): Promise<Analysis | null> => {
      await this.init();
      return this.kind === "stockfish" ? this.runSf(fen, limits) : this.runBuiltin(fen, limits);
    };
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => null);
    return p;
  }

  private runSf(fen: string, l: Limits): Promise<Analysis | null> {
    return new Promise((resolve) => {
      const w = this.sf!;
      if (l.elo !== undefined) {
        if (l.elo >= 1320) {
          w.postMessage("setoption name UCI_LimitStrength value true");
          w.postMessage(`setoption name UCI_Elo value ${Math.min(3190, l.elo)}`);
          w.postMessage("setoption name Skill Level value 20");
        } else {
          w.postMessage("setoption name UCI_LimitStrength value false");
          w.postMessage(`setoption name Skill Level value ${Math.max(0, Math.round((l.elo - 400) / 150))}`);
        }
      } else {
        w.postMessage("setoption name UCI_LimitStrength value false");
        w.postMessage("setoption name Skill Level value 20");
      }
      this.sfJob = { fen, resolve, last: null };
      w.postMessage(`position fen ${fen}`);
      const parts = ["go"];
      if (l.depth) parts.push("depth", String(l.depth));
      if (l.movetime) parts.push("movetime", String(l.movetime));
      w.postMessage(parts.join(" "));
    });
  }

  private ensureBuiltin(): Worker {
    if (!this.bi) {
      const w = new BuiltinWorker();
      this.bi = w;
      w.onmessage = (e: MessageEvent<{ id: number; result?: SearchResult; error?: string }>) => {
        const job = this.biJob;
        if (!job || job.id !== e.data.id) return;
        this.biJob = undefined;
        job.resolve(e.data.result ?? null);
      };
    }
    return this.bi as Worker;
  }

  private runBuiltin(fen: string, l: Limits): Promise<Analysis | null> {
    return new Promise((resolve) => {
      const w = this.ensureBuiltin();
      const id = ++this.biId;
      this.biJob = { id, resolve };
      const opts: SearchOptions = { depth: l.depth, movetime: l.movetime };
      if (l.elo !== undefined) opts.noise = Math.max(0, (1500 - l.elo) / 4);
      w.postMessage({ id, fen, opts });
    });
  }

  /** Cancela el análisis en curso (p. ej. al salir de la pantalla). */
  stop() {
    if (this.sfJob) {
      // 'stop' hace que Stockfish emita bestmove con lo que lleva; resolvemos como cancelado.
      const job = this.sfJob;
      this.sfJob = undefined;
      this.stale++;
      this.sf?.postMessage("stop");
      job.resolve(null);
    }
    if (this.biJob) {
      const job = this.biJob;
      this.biJob = undefined;
      this.bi?.terminate();
      this.bi = undefined;
      job.resolve(null);
    }
  }
}

export const engine = new EngineManager();
