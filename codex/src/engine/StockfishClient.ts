import { parseEngineLine, type EngineLine } from "../domain/uci";

export interface EngineOptions {
  depth?: number;
  skill?: number;
  elo?: number;
  timeMs?: number;
}

interface PendingSearch {
  resolve: (line: EngineLine | null) => void;
  lastInfo: string;
}

export class StockfishClient {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private pending: PendingSearch | null = null;
  private onStatus?: (message: string) => void;

  constructor(onStatus?: (message: string) => void) {
    this.onStatus = onStatus;
  }

  private initialize(): Promise<void> {
    if (this.ready) return this.ready;

    this.ready = new Promise((resolve, reject) => {
      try {
        const scriptUrl = new URL("./stockfish/stockfish-19-lite-single.js", document.baseURI);
        this.worker = new Worker(scriptUrl);
        const timeout = window.setTimeout(() => reject(new Error("El motor tardó demasiado en iniciar")), 15_000);

        this.worker.onerror = (event) => {
          window.clearTimeout(timeout);
          this.onStatus?.("No se pudo cargar el motor local.");
          reject(new Error(event.message || "Error del worker de Stockfish"));
        };

        this.worker.onmessage = (event: MessageEvent<string>) => {
          const line = String(event.data ?? "");
          if (line === "uciok") {
            this.worker?.postMessage("setoption name Threads value 1");
            this.worker?.postMessage("setoption name Hash value 16");
            this.worker?.postMessage("isready");
            return;
          }
          if (line === "readyok") {
            window.clearTimeout(timeout);
            this.onStatus?.("Motor local listo");
            resolve();
            return;
          }
          if (line.startsWith("info ") && this.pending) this.pending.lastInfo = line;
          if (line.startsWith("bestmove ") && this.pending) {
            const request = this.pending;
            this.pending = null;
            request.resolve(parseEngineLine(request.lastInfo, line));
          }
        };

        this.worker.postMessage("uci");
        this.onStatus?.("Preparando Stockfish...");
      } catch (error) {
        reject(error);
      }
    });

    return this.ready;
  }

  async search(fen: string, options: EngineOptions = {}): Promise<EngineLine | null> {
    await this.initialize();
    if (!this.worker) throw new Error("El motor no está disponible");
    if (this.pending) {
      this.worker.postMessage("stop");
      for (let attempt = 0; this.pending && attempt < 200; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
    }

    const skill = Math.max(0, Math.min(20, options.skill ?? 10));
    const elo = Math.max(1320, Math.min(3190, options.elo ?? 1800));
    const depth = Math.max(5, Math.min(18, options.depth ?? 10));
    const time = options.timeMs === undefined ? 0 : Math.max(100, Math.min(5000, options.timeMs));

    return new Promise((resolve) => {
      this.pending = { resolve, lastInfo: "" };
      this.worker?.postMessage(`setoption name Skill Level value ${skill}`);
      this.worker?.postMessage("setoption name UCI_LimitStrength value true");
      this.worker?.postMessage(`setoption name UCI_Elo value ${elo}`);
      this.worker?.postMessage(`position fen ${fen}`);
      this.worker?.postMessage(time ? `go movetime ${time}` : `go depth ${depth}`);
    });
  }

  stop(): void {
    if (!this.pending || !this.worker) return;
    this.worker.postMessage("stop");
  }

  dispose(): void {
    this.stop();
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    this.pending?.resolve(null);
    this.pending = null;
  }
}

export function engineDepth(profile: "ahorro" | "equilibrado" | "maximo"): number {
  if (profile === "ahorro") return 7;
  if (profile === "maximo") return 13;
  return 10;
}