import { spawn } from "node:child_process";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const temporary = await mkdtemp(join(tmpdir(), "chess-clau-stockfish-"));
const enginePath = join(temporary, "stockfish.cjs");
const wasmPath = join(temporary, "stockfish.wasm");
await copyFile("public/stockfish/stockfish-19-lite-single.js", enginePath);
await copyFile("public/stockfish/stockfish-19-lite-single.wasm", wasmPath);

try {
  const engine = spawn(process.execPath, [enginePath], { stdio: ["pipe", "pipe", "pipe"] });
  let buffer = "";
  let bestMove = "";
  let handshakeReady = false;
  let searchStarted = false;
  let stderr = "";

  const result = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      engine.kill("SIGKILL");
      reject(new Error("Stockfish no respondió en 30 segundos"));
    }, 30_000);

    engine.stdout.on("data", (chunk) => {
      buffer += chunk.toString();
      for (;;) {
        const end = buffer.indexOf("\n");
        if (end < 0) break;
        const line = buffer.slice(0, end).trim();
        buffer = buffer.slice(end + 1);
        if (line === "uciok") {
          engine.stdin.write("setoption name Threads value 1\n");
          engine.stdin.write("setoption name Hash value 16\n");
          engine.stdin.write("setoption name Skill Level value 3\n");
          engine.stdin.write("setoption name UCI_LimitStrength value true\n");
          engine.stdin.write("setoption name UCI_Elo value 1500\n");
          engine.stdin.write("isready\n");
        } else if (line === "readyok" && !handshakeReady) {
          handshakeReady = true;
          engine.stdin.write("position startpos\ngo depth 7\n");
          searchStarted = true;
        } else if (line.startsWith("bestmove ")) {
          bestMove = line;
          engine.stdin.write("quit\n");
        }
      }
    });
    engine.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    engine.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    engine.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0 && handshakeReady && searchStarted && /^bestmove [a-h][1-8][a-h][1-8][qrbn]?/.test(bestMove)) resolve(bestMove);
      else reject(new Error(`Stockfish terminó sin una jugada válida (código ${code}). ${stderr}`));
    });
    engine.stdin.write("uci\n");
  });

  console.log(`Stockfish UCI OK: ${result}`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}