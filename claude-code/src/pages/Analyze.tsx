import { useEffect, useMemo, useRef, useState } from "react";
import Board, { type MoveAttempt } from "@/components/Board";
import { Bar, Button, Card, Chip, Empty, PageHeader } from "@/components/ui";
import { addMove, deleteNode, mainline, parsePgn, splitGames, writePgn, type PgnGame, type PgnNode } from "@/lib/pgn";
import { CLASS_LABEL, CLASS_SYMBOL, START_FEN, winPct, type MoveClass } from "@/lib/chessUtil";
import { analyzeGame, summarize, type PlyReview } from "@/lib/review";
import { engine } from "@/lib/engine";
import { handoff } from "@/lib/handoff";
import { useStore, getState } from "@/lib/store";
import { analysisDone, saveGame, toast } from "@/lib/actions";
import { makeRoot } from "@/lib/pgn";
import { cn } from "@/utils/cn";

const emptyGame = (): PgnGame => ({ headers: {}, root: makeRoot(START_FEN), result: "*" });

const CLS_COLOR: Record<MoveClass, string> = {
  best: "text-good",
  good: "text-good",
  inaccuracy: "text-amber-500",
  mistake: "text-orange-500",
  blunder: "text-danger",
};

function fmtEval(cp: number, mate?: number): string {
  if (mate !== undefined) return `${mate > 0 ? "+" : "-"}M${Math.abs(mate)}`;
  const v = cp / 100;
  return (v > 0 ? "+" : "") + v.toFixed(2);
}

function headerLabel(pgn: string): string {
  const g = (k: string) => new RegExp(`\\[${k} "([^"]*)"\\]`).exec(pgn)?.[1] ?? "?";
  return `${g("White")} – ${g("Black")} (${g("Result")})`;
}

export default function Analyze() {
  const [game, setGame] = useState<PgnGame>(emptyGame);
  const [cursor, setCursor] = useState<PgnNode>(game.root);
  const [ver, force] = useState(0);
  const rerender = () => force((x) => x + 1);
  const [flip, setFlip] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [candidates, setCandidates] = useState<string[]>([]);
  const [reviews, setReviews] = useState<PlyReview[] | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [gameId, setGameId] = useState<string | undefined>();
  const [user, setUser] = useState("");
  const [busyNet, setBusyNet] = useState(false);
  const cancel = useRef(false);
  const saved = useStore((s) => s.games);
  const kind = engine.kind;

  const load = (pgn: string, id?: string) => {
    try {
      const g = parsePgn(pgn);
      setGame(g);
      setCursor(g.root);
      setReviews(null);
      setGameId(id);
      setError("");
      setCandidates([]);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const loadText = (t: string) => {
    const games = splitGames(t);
    if (games.length > 1) {
      setCandidates(games);
      setError("");
    } else if (games.length === 1) load(games[0]);
    else setError("Pega un PGN primero.");
  };

  useEffect(() => {
    void engine.init();
    if (handoff.analyze) {
      load(handoff.analyze.pgn, handoff.analyze.gameId);
      handoff.analyze = undefined;
    }
    return () => {
      cancel.current = true;
      engine.stop();
    };
  }, []);

  const line = useMemo(() => mainline(game.root), [game, ver]);
  const reviewByNode = useMemo(() => {
    const m = new Map<number, PlyReview>();
    if (reviews && reviews.length === line.length) line.forEach((n, i) => m.set(n.id, reviews[i]));
    return m;
  }, [reviews, line]);
  const cur = reviewByNode.get(cursor.id);

  // Navegación con teclado
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if ((e.target as HTMLElement)?.getAttribute?.("role") === "button" && e.key.startsWith("Arrow")) return;
      if (e.key === "ArrowLeft" && cursor.parent) setCursor(cursor.parent);
      if (e.key === "ArrowRight" && cursor.children[0]) setCursor(cursor.children[0]);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [cursor]);

  const onMove = (m: MoveAttempt) => {
    const n = addMove(cursor, { from: m.from, to: m.to, promotion: m.promotion });
    setCursor(n);
    rerender();
  };

  const lastEnd = () => {
    let n = cursor;
    while (n.children[0]) n = n.children[0];
    setCursor(n);
  };

  const runReview = async () => {
    if (!line.length) return toast("Carga una partida con jugadas para revisarla.");
    cancel.current = false;
    setProgress({ done: 0, total: line.length + 1 });
    const res = await analyzeGame(
      line.map((n) => ({ uci: n.uci, san: n.san, fenBefore: n.parent!.fen, fenAfter: n.fen })),
      game.root.fen,
      (done, total) => setProgress({ done, total }),
      engine.reviewLimits(),
      () => cancel.current
    );
    setProgress(null);
    if (!res) return;
    setReviews(res);
    const id = gameId ?? `g-${Date.now()}`;
    setGameId(id);
    const prev = getState().games.find((g) => g.id === id);
    saveGame({
      id,
      at: prev?.at ?? Date.now(),
      pgn: writePgn(game),
      white: game.headers.White ?? "?",
      black: game.headers.Black ?? "?",
      result: game.result,
      review: summarize(res),
    });
    if (!prev?.review) analysisDone();
  };

  const stopReview = () => {
    cancel.current = true;
    engine.stop();
    setProgress(null);
  };

  const exportPgn = () => {
    const blob = new Blob([writePgn(game)], { type: "application/x-chess-pgn" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "partida-chess-clau.pgn";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const copyPgn = async () => {
    try {
      await navigator.clipboard.writeText(writePgn(game));
      toast("PGN copiado", "ok");
    } catch {
      setText(writePgn(game));
      toast("No se pudo copiar: lo dejé en el cuadro de texto");
    }
  };

  const fromLichess = async () => {
    if (!user.trim()) return;
    setBusyNet(true);
    setError("");
    try {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user.trim())}?max=8&clocks=false&evals=false&opening=false`, { headers: { Accept: "application/x-chess-pgn" } });
      if (!r.ok) throw new Error(r.status === 404 ? "No existe ese usuario en Lichess." : `Lichess respondió ${r.status}.`);
      const games = splitGames(await r.text());
      if (!games.length) throw new Error("Ese usuario no tiene partidas recientes.");
      setCandidates(games);
    } catch (e) {
      setError(e instanceof TypeError ? "No hay conexión con Lichess. Esta función necesita internet; el resto de la app sigue funcionando." : (e as Error).message);
    } finally {
      setBusyNet(false);
    }
  };

  const counts = useMemo(() => (reviews ? summarize(reviews) : null), [reviews]);
  const arrows = cur && cur.best && cur.cls !== "best" ? [{ from: cur.best.slice(0, 2), to: cur.best.slice(2, 4), color: "rgba(31,138,91,0.9)" }] : [];
  const lastMove: [string, string] | null = cursor.uci ? [cursor.uci.slice(0, 2), cursor.uci.slice(2, 4)] : null;

  return (
    <div className="space-y-4">
      <PageHeader title="Analizar" subtitle="Laboratorio PGN y revisión con motor" right={<span className="rounded-full bg-brand/15 px-2 py-1 text-xs font-bold text-brand">{kind === "stockfish" ? "Stockfish" : kind === "builtin" ? "Motor básico" : "…"}</span>} />
      <Board fen={cursor.fen} orientation={flip ? "b" : "w"} interactive="both" onMove={onMove} lastMove={lastMove} arrows={arrows} />

      <div className="grid grid-cols-5 gap-2" role="toolbar" aria-label="Navegación de la partida">
        <Button variant="ghost" aria-label="Al inicio" onClick={() => setCursor(game.root)}>⏮</Button>
        <Button variant="ghost" aria-label="Jugada anterior" disabled={!cursor.parent} onClick={() => cursor.parent && setCursor(cursor.parent)}>◀</Button>
        <Button variant="ghost" aria-label="Jugada siguiente" disabled={!cursor.children[0]} onClick={() => cursor.children[0] && setCursor(cursor.children[0])}>▶</Button>
        <Button variant="ghost" aria-label="Al final" onClick={lastEnd}>⏭</Button>
        <Button variant="ghost" aria-label="Girar tablero" onClick={() => setFlip(!flip)}>⇅</Button>
      </div>

      {cur && (
        <Card className="slide-up text-sm" aria-live="polite">
          <p className="font-bold">
            <span className={cn("text-lg", CLS_COLOR[cur.cls])}>{CLASS_SYMBOL[cur.cls]}</span> {cur.san} — {CLASS_LABEL[cur.cls]} <span className="ml-1 text-muted">({fmtEval(cur.evalAfter, cur.mateAfter)})</span>
          </p>
          {cur.cls !== "best" && cur.bestSan && (
            <p className="mt-1">
              Mejor alternativa: <b>{cur.bestSan}</b> <span className="text-muted">(evaluación {fmtEval(cur.evalBefore, cur.mateBefore)})</span>. {cur.cls === "blunder" || cur.cls === "mistake" ? `Perdiste ${Math.round(cur.loss)} puntos de probabilidad de ganar.` : ""}
            </p>
          )}
        </Card>
      )}

      <section aria-label="Jugadas">
        <h2 className="mb-2 font-extrabold">Jugadas y variantes</h2>
        <div className="max-h-56 overflow-y-auto rounded-xl border border-line bg-card p-3 text-[15px] leading-8">
          {game.root.comment && <p className="mb-1 text-sm italic text-muted">{game.root.comment}</p>}
          {game.root.children.length === 0 ? (
            <span className="text-muted">Juega en el tablero o importa un PGN. Si juegas otra jugada en una posición, se crea una variante.</span>
          ) : (
            <MoveTree parent={game.root} cursor={cursor} onSelect={setCursor} reviews={reviewByNode} force={false} />
          )}
        </div>
        <label className="mt-3 block text-sm font-semibold" htmlFor="cmt">
          Comentario de la jugada seleccionada
        </label>
        <textarea
          id="cmt"
          rows={2}
          disabled={!cursor.parent && false}
          value={cursor.comment ?? ""}
          onChange={(e) => {
            cursor.comment = e.target.value || undefined;
            rerender();
          }}
          placeholder="Escribe una nota…"
          className="mt-1 w-full rounded-xl border border-line bg-card p-3 text-base"
        />
        {cursor.parent && (
          <Button
            variant="ghost"
            className="mt-2 w-full"
            onClick={() => {
              const p = cursor.parent!;
              deleteNode(cursor);
              setCursor(p);
              setReviews(null);
            }}
          >
            🗑 Borrar esta jugada y las siguientes
          </Button>
        )}
      </section>

      <section aria-label="Revisión de la partida">
        <h2 className="mb-2 font-extrabold">Revisión de partida</h2>
        {progress ? (
          <Card className="space-y-2">
            <p className="text-sm">
              Analizando posición {progress.done} de {progress.total}…
            </p>
            <Bar pct={(progress.done / progress.total) * 100} label="Progreso del análisis" />
            <Button variant="ghost" className="w-full" onClick={stopReview}>
              Cancelar
            </Button>
          </Card>
        ) : (
          <Button className="w-full" onClick={runReview}>
            🔍 Revisar con el motor ({line.length} jugadas)
          </Button>
        )}
        {kind === "builtin" && <p className="mt-2 text-xs text-muted">Stockfish no está disponible aquí: se usa el motor básico (menos preciso).</p>}
        {reviews && counts && (
          <div className="mt-3 space-y-3">
            <EvalChart reviews={reviews} line={line} cursor={cursor} onPick={setCursor} />
            <div className="grid grid-cols-2 gap-2 text-center">
              <Card>
                <p className="text-xs text-muted">Precisión · Blancas</p>
                <p className="text-2xl font-extrabold">{counts.acc.w}%</p>
              </Card>
              <Card>
                <p className="text-xs text-muted">Precisión · Negras</p>
                <p className="text-2xl font-extrabold">{counts.acc.b}%</p>
              </Card>
            </div>
            <Card className="text-sm">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th scope="col">Clasificación</th>
                    <th scope="col">Blancas</th>
                    <th scope="col">Negras</th>
                  </tr>
                </thead>
                <tbody>
                  {(["best", "good", "inaccuracy", "mistake", "blunder"] as MoveClass[]).map((c) => (
                    <tr key={c}>
                      <td className={cn("py-0.5 font-semibold", CLS_COLOR[c])}>
                        {CLASS_SYMBOL[c]} {CLASS_LABEL[c]}
                      </td>
                      <td>{counts.counts[c].w}</td>
                      <td>{counts.counts[c].b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <div>
              <p className="mb-1 text-sm font-bold">Momentos clave</p>
              <div className="flex flex-wrap gap-2">
                {reviews
                  .filter((r) => r.cls === "blunder" || r.cls === "mistake")
                  .map((r) => (
                    <Chip key={r.index} onClick={() => setCursor(line[r.index])}>
                      {Math.floor(r.index / 2) + 1}
                      {r.color === "w" ? "." : "..."} {r.san} {CLASS_SYMBOL[r.cls]}
                    </Chip>
                  ))}
                {!reviews.some((r) => r.cls === "blunder" || r.cls === "mistake") && <span className="text-sm text-muted">Sin errores graves. ¡Buena partida!</span>}
              </div>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Importar y exportar" className="space-y-3">
        <h2 className="font-extrabold">Importar y exportar PGN</h2>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="PGN" placeholder='[Event "…"]  1. e4 e5 2. Nf3 …' className="w-full rounded-xl border border-line bg-card p-3 font-mono text-sm" />
        {error && (
          <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => loadText(text)}>Cargar PGN</Button>
          <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-line bg-card px-4 font-semibold">
            Abrir archivo
            <input
              type="file"
              accept=".pgn,text/plain"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) loadText(await f.text());
                e.target.value = "";
              }}
            />
          </label>
          <Button variant="ghost" onClick={copyPgn}>Copiar PGN</Button>
          <Button variant="ghost" onClick={exportPgn}>Descargar .pgn</Button>
        </div>
        {candidates.length > 0 && (
          <Card>
            <p className="mb-2 text-sm font-bold">Elige una partida ({candidates.length})</p>
            <ul className="space-y-1">
              {candidates.map((c, i) => (
                <li key={i}>
                  <button className="min-h-11 w-full rounded-lg border border-line px-3 text-left text-sm" onClick={() => load(c)}>
                    {headerLabel(c)}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Card>
          <label htmlFor="lichess" className="text-sm font-bold">
            Importar de Lichess (necesita internet)
          </label>
          <div className="mt-2 flex gap-2">
            <input id="lichess" value={user} onChange={(e) => setUser(e.target.value)} placeholder="usuario" autoCapitalize="none" className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base" />
            <Button onClick={fromLichess} disabled={busyNet}>
              {busyNet ? "…" : "Buscar"}
            </Button>
          </div>
        </Card>
        <div>
          <h3 className="mb-2 text-sm font-bold">Tus partidas guardadas</h3>
          {saved.length === 0 ? (
            <Empty>Las partidas contra bots y las revisadas se guardan aquí.</Empty>
          ) : (
            <ul className="space-y-1">
              {saved.slice(0, 8).map((g) => (
                <li key={g.id}>
                  <button className="flex min-h-11 w-full items-center justify-between rounded-lg border border-line bg-card px-3 text-left text-sm" onClick={() => load(g.pgn, g.id)}>
                    <span>
                      {g.white} – {g.black} · {g.result}
                    </span>
                    <span className="text-xs text-muted">{g.review ? `✓ ${g.review.acc.w}/${g.review.acc.b}%` : new Date(g.at).toLocaleDateString("es")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function MoveBtn({ node, cursor, onSelect, reviews, forceNum }: { node: PgnNode; cursor: PgnNode; onSelect: (n: PgnNode) => void; reviews: Map<number, PlyReview>; forceNum: boolean }) {
  const fp = node.parent!.fen.split(" ");
  const white = fp[1] === "w";
  const r = reviews.get(node.id);
  const flagged = r && (r.cls === "inaccuracy" || r.cls === "mistake" || r.cls === "blunder");
  return (
    <>
      {(white || forceNum) && <span className="mr-0.5 text-muted">{fp[5]}{white ? "." : "..."}</span>}
      <button
        onClick={() => onSelect(node)}
        aria-current={cursor.id === node.id}
        className={cn("mr-1 rounded px-1 py-0.5 font-bold", cursor.id === node.id ? "bg-accent text-black" : "")}
      >
        {node.san}
        {flagged && <span className={CLS_COLOR[r.cls]}>{CLASS_SYMBOL[r.cls]}</span>}
        {node.comment && <span title={node.comment} aria-label="con comentario"> 💬</span>}
      </button>
    </>
  );
}

function MoveTree({ parent, cursor, onSelect, reviews, force }: { parent: PgnNode; cursor: PgnNode; onSelect: (n: PgnNode) => void; reviews: Map<number, PlyReview>; force: boolean }) {
  if (!parent.children.length) return null;
  const [main, ...vars] = parent.children;
  return (
    <>
      <MoveBtn node={main} cursor={cursor} onSelect={onSelect} reviews={reviews} forceNum={force} />
      {vars.map((v) => (
        <span key={v.id} className="text-sm text-muted">
          ({" "}
          <MoveBtn node={v} cursor={cursor} onSelect={onSelect} reviews={reviews} forceNum />
          <MoveTree parent={v} cursor={cursor} onSelect={onSelect} reviews={reviews} force={false} /> )
        </span>
      ))}
      <MoveTree parent={main} cursor={cursor} onSelect={onSelect} reviews={reviews} force={vars.length > 0} />
    </>
  );
}

function EvalChart({ reviews, line, cursor, onPick }: { reviews: PlyReview[]; line: PgnNode[]; cursor: PgnNode; onPick: (n: PgnNode) => void }) {
  const W = 300;
  const H = 90;
  const pts = [reviews[0].evalBefore, ...reviews.map((r) => r.evalAfter)];
  const x = (i: number) => (pts.length === 1 ? 0 : (i / (pts.length - 1)) * W);
  const y = (cp: number) => H - (winPct(cp) / 100) * H;
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join(" ");
  const idx = line.findIndex((n) => n.id === cursor.id) + 1;
  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-xl border border-line bg-card"
        role="img"
        aria-label="Gráfica de evaluación: arriba ventaja de blancas, abajo de negras"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left) / r.width) * (pts.length - 1));
          onPick(i <= 0 ? line[0].parent! : line[Math.min(line.length, i) - 1]);
        }}
      >
        <path d={`${path} L${W} ${H} L0 ${H} Z`} fill="var(--ink)" opacity="0.12" />
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--muted)" strokeDasharray="3 3" strokeWidth="0.7" />
        <path d={path} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
        {idx > 0 && <line x1={x(idx)} x2={x(idx)} y1="0" y2={H} stroke="var(--accent)" strokeWidth="2" />}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">Toca la gráfica para saltar a esa jugada.</figcaption>
    </figure>
  );
}
