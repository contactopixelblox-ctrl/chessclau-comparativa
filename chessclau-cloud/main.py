import asyncio
import os
import shutil
import subprocess
import threading
import time
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from starlette.responses import JSONResponse

app = FastAPI(title="ChessClau Cloud Engine", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://contactopixelblox-ctrl.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)
ENGINE_PATH = os.environ.get("STOCKFISH_PATH") or shutil.which("stockfish") or "/usr/games/stockfish"
MAX_DEPTH = int(os.environ.get("MAX_DEPTH", "12"))
MAX_SECONDS = float(os.environ.get("MAX_SECONDS", "5"))
_lock = threading.Lock()
_recent: dict[str, float] = {}

class AnalyzeRequest(BaseModel):
    fen: str = Field(min_length=10, max_length=120)
    depth: int = Field(default=10, ge=6, le=20)
    movetime_ms: int = Field(default=1200, ge=250, le=5000)

@app.get("/")
def root():
    return {"service": "ChessClau Cloud Engine", "status": "ok", "engine": "Stockfish", "maxDepth": MAX_DEPTH}

@app.get("/health")
def health():
    return {"status": "ok", "engineAvailable": os.path.isfile(ENGINE_PATH) or shutil.which(ENGINE_PATH) is not None}

@app.middleware("http")
async def protect_requests(request: Request, call_next):
    if request.url.path == "/analyze" and request.method == "POST":
        length = request.headers.get("content-length")
        if length and int(length) > 4096:
            return JSONResponse({"detail": "Request too large"}, status_code=413)
        client = request.client.host if request.client else "unknown"
        now = time.monotonic()
        if now - _recent.get(client, 0.0) < 0.7:
            return JSONResponse({"detail": "Too many requests; wait briefly"}, status_code=429)
        _recent[client] = now
        if len(_recent) > 2000:
            for key in [k for k, value in _recent.items() if value < now - 60]:
                _recent.pop(key, None)
    return await call_next(request)

def run_stockfish(fen: str, depth: int, movetime_ms: int) -> dict:
    if not (os.path.isfile(ENGINE_PATH) or shutil.which(ENGINE_PATH)):
        raise RuntimeError("Stockfish executable not found")
    depth = min(depth, MAX_DEPTH)
    movetime_ms = min(movetime_ms, int(MAX_SECONDS * 1000))
    with _lock:
        proc = subprocess.Popen([ENGINE_PATH], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL, text=True, bufsize=1)
        try:
            assert proc.stdin is not None and proc.stdout is not None
            proc.stdin.write("uci\n")
            proc.stdin.flush()
            deadline = time.monotonic() + 4
            while time.monotonic() < deadline:
                if proc.stdout.readline().strip() == "uciok":
                    break
            else:
                raise TimeoutError("Stockfish did not initialize")
            proc.stdin.write("isready\n")
            proc.stdin.flush()
            deadline = time.monotonic() + 3
            while time.monotonic() < deadline:
                if proc.stdout.readline().strip() == "readyok":
                    break
            proc.stdin.write(f"position fen {fen}\n")
            proc.stdin.write(f"go depth {depth} movetime {movetime_ms}\n")
            proc.stdin.flush()
            bestmove: Optional[str] = None
            score_cp: Optional[int] = None
            score_mate: Optional[int] = None
            pv: list[str] = []
            reached_depth = 0
            deadline = time.monotonic() + MAX_SECONDS + 3
            while time.monotonic() < deadline:
                line = proc.stdout.readline()
                if not line:
                    break
                parts = line.strip().split()
                if parts and parts[0] == "info":
                    if "depth" in parts:
                        try: reached_depth = max(reached_depth, int(parts[parts.index("depth") + 1]))
                        except (ValueError, IndexError): pass
                    if "score" in parts:
                        try:
                            si = parts.index("score")
                            kind, value = parts[si + 1], int(parts[si + 2])
                            if kind == "cp": score_cp, score_mate = value, None
                            elif kind == "mate": score_mate, score_cp = value, None
                        except (ValueError, IndexError): pass
                    if "pv" in parts:
                        pv = parts[parts.index("pv") + 1:]
                if parts and parts[0] == "bestmove" and len(parts) > 1:
                    bestmove = parts[1]
                    break
            if not bestmove:
                raise TimeoutError("Analysis timed out")
            return {"bestMove": None if bestmove == "(none)" else bestmove, "scoreCp": score_cp,
                    "scoreMate": score_mate, "pv": pv, "depth": reached_depth,
                    "engine": "Stockfish", "source": "cloud"}
        finally:
            try:
                if proc.stdin:
                    proc.stdin.write("quit\n")
                    proc.stdin.flush()
            except Exception:
                pass
            try: proc.terminate()
            except Exception: pass
            try: proc.wait(timeout=0.5)
            except Exception:
                try: proc.kill()
                except Exception: pass

@app.post("/analyze")
async def analyze(body: AnalyzeRequest):
    try:
        return await asyncio.to_thread(run_stockfish, body.fen, body.depth, body.movetime_ms)
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Engine error: " + str(exc))
