import { useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Move, type Square } from "chess.js";
import { ChessBoard } from "../components/ChessBoard";
import { Icon } from "../components/Icon";
import { engineDepth, StockfishClient } from "../engine/StockfishClient";
import { scoreForWhite } from "../domain/uci";
import type { AcademyProgress, SavedGame } from "../domain/types";

const samplePgn = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7";

interface AnalyzeViewProps {
  progress: AcademyProgress;
  initialPgn?: string | null;
  savedGames: SavedGame[];
  notify: (message: string) => void;
  onOpenPgn: (pgn: string) => void;
}

interface PgnState {
  moves: Move[];
  fens: string[];
  comments: Record<number, string>;
}

interface EvaluatedPosition {
  score: number;
  bestMove: string | null;
}

function parsePgnState(pgn: string): PgnState {
  const game = new Chess();
  game.loadPgn(pgn);
  const moves = game.history({ verbose: true });
  const comments: Record<number, string> = {};
  const commentList = game.getComments();
  const replay = new Chess();
  replay.loadPgn(pgn);
  while (replay.history().length) replay.undo();
  const fens = [replay.fen()];
  for (const move of moves) {
    replay.move(move.san);
    fens.push(replay.fen());
  }
  commentList.forEach((item) => {
    const ply = fens.indexOf(item.fen);
    if (ply !== -1) comments[ply] = item.comment;
  });
  return { moves, fens, comments };
}

function moveFromUci(game: Chess, uci: string): string {
  const match = uci.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
  if (!match) return uci;
  try {
    return game.move({ from: match[1], to: match[2], promotion: match[3] }).san;
  } catch {
    return uci;
  }
}

function scoreMove(move: Move, before: number, after: number): { label: string; loss: number } {
  const loss = Math.max(0, move.color === "w" ? before - after : after - before);
  if (loss <= 0.15) return { label: "Mejor", loss };
  if (loss <= 0.4) return { label: "Buena", loss };
  if (loss <= 0.8) return { label: "Imprecisión", loss };
  if (loss <= 1.5) return { label: "Error", loss };
  return { label: "Error grave", loss };
}

function moveNumber(move: Move): number {
  return Number(move.before.split(" ")[5] ?? 1);
}

function variantPgn(moves: Move[]): string {
  return moves.map((move, index) => {
    const prefix = move.color === "w" ? `${moveNumber(move)}.` : index === 0 ? `${moveNumber(move)}...` : "";
    return `${prefix}${prefix ? " " : ""}${move.san}`;
  }).join(" ");
}

function movesPgn(moves: Move[], comments: Record<number, string>, variation: Move[], variationStart: number): string {
  const parts = moves.map((move, index) => {
    const number = moveNumber(move);
    const prefix = move.color === "w" ? `${number}.` : index === 0 ? `${number}...` : "";
    const comment = comments[index + 1] ? ` {${comments[index + 1].replace(/[{}]/g, "")}}` : "";
    const branchAnchor = Math.max(0, variationStart - 1);
    const branch = variation.length && index === branchAnchor ? ` (${variantPgn(variation)})` : "";
    return `${prefix ? `${prefix} ` : ""}${move.san}${comment}${branch}`;
  });
  const finalComment = comments[moves.length] && !parts.length ? `{${comments[moves.length]}}` : "";
  return `${parts.join(" ")}${finalComment}`.trim();
}

function graphPoints(positions: EvaluatedPosition[], width: number, height: number): string {
  if (positions.length < 2) return "";
  const range = 8;
  return positions.map((item, index) => {
    const x = (index / (positions.length - 1)) * width;
    const y = height - ((Math.max(-range, Math.min(range, item.score)) + range) / (range * 2)) * height;
    return `${x},${y}`;
  }).join(" ");
}

export function AnalyzeView({ progress, initialPgn, savedGames, notify, onOpenPgn }: AnalyzeViewProps) {
  const initialText = initialPgn ?? samplePgn;
  const [pgnInput, setPgnInput] = useState(initialText);
  const [activePgn, setActivePgn] = useState(initialText);
  const [pgnState, setPgnState] = useState<PgnState>(() => parsePgnState(initialText));
  const [currentPly, setCurrentPly] = useState(0);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<Record<number, string>>(pgnState.comments);
  const [variantMode, setVariantMode] = useState(false);
  const [variantMoves, setVariantMoves] = useState<Move[]>([]);
  const [variantStartPly, setVariantStartPly] = useState(0);
  const [variantFen, setVariantFen] = useState("");
  const variantGame = useRef<Chess | null>(null);
  const [reviewPositions, setReviewPositions] = useState<EvaluatedPosition[]>([]);
  const [reviewRunning, setReviewRunning] = useState(false);
  const [reviewCount, setReviewCount] = useState(0);
  const [engineStatus, setEngineStatus] = useState("Análisis bajo demanda");
  const [engineError, setEngineError] = useState("");
  const clientRef = useRef<StockfishClient | null>(null);
  const cancelReview = useRef(false);

  const currentFen = variantMode ? variantFen : pgnState.fens[currentPly] ?? pgnState.fens[0];
  const lastMove = !variantMode && currentPly > 0 ? pgnState.moves[currentPly - 1] : variantMode && variantMoves.length ? variantMoves[variantMoves.length - 1] : null;
  const currentComment = comments[currentPly] ?? "";
  const currentGameTurn = useMemo(() => new Chess(currentFen).turn(), [currentFen]);
  const reviewedMoves = useMemo(() => pgnState.moves.map((move, index) => {
    const before = reviewPositions[index];
    const after = reviewPositions[index + 1];
    return before && after ? { move, index, ...scoreMove(move, before.score, after.score), bestMove: before.bestMove } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null), [pgnState.moves, reviewPositions]);

  useEffect(() => {
    const client = new StockfishClient((message) => setEngineStatus(message));
    clientRef.current = client;
    const pauseWhenHidden = () => { if (document.hidden) client.stop(); };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      cancelReview.current = true;
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  function loadText(value: string) {
    try {
      cancelReview.current = true;
      clientRef.current?.stop();
      const parsed = parsePgnState(value);
      setActivePgn(value);
      setPgnInput(value);
      setPgnState(parsed);
      setComments(parsed.comments);
      setCurrentPly(0);
      setError("");
      setReviewPositions([]);
      setVariantMoves([]);
      setVariantMode(false);
      setEngineError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo leer el PGN.");
    }
  }

  useEffect(() => {
    if (initialPgn && initialPgn !== activePgn) loadText(initialPgn);
  }, [initialPgn]);

  function startVariation() {
    variantGame.current = new Chess(currentFen);
    setVariantStartPly(currentPly);
    setVariantMoves([]);
    setVariantFen(currentFen);
    setVariantMode(true);
    setError("");
  }

  function playVariant(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (!variantGame.current) return;
    try {
      const move = variantGame.current.move({ from, to, promotion });
      setVariantMoves((current) => [...current, move]);
      setVariantFen(variantGame.current.fen());
    } catch {
      setError("Esa jugada no pertenece a la variante actual.");
    }
  }

  async function runReview() {
    if (reviewRunning) {
      cancelReview.current = true;
      clientRef.current?.stop();
      setReviewRunning(false);
      return;
    }
    const client = clientRef.current;
    if (!client) return;
    cancelReview.current = false;
    setEngineError("");
    setReviewRunning(true);
    setReviewPositions([]);
    setReviewCount(0);
    const positions = pgnState.fens.slice(0, 51);
    const evaluations: EvaluatedPosition[] = [];
    try {
      for (const fen of positions) {
        if (cancelReview.current) break;
        const result = await client.search(fen, { depth: engineDepth(progress.settings.engineProfile) });
        if (cancelReview.current) break;
        evaluations.push({ score: result ? scoreForWhite(result.cp, fen) : 0, bestMove: result?.bestMove ?? null });
        setReviewPositions([...evaluations]);
        setReviewCount(evaluations.length);
      }
    } catch {
      setEngineError("No se pudo iniciar el motor local. El PGN sigue disponible para navegar y anotar.");
    } finally {
      setReviewRunning(false);
      if (!cancelReview.current && evaluations.length === positions.length) notify("Análisis terminado.");
    }
  }

  function makeExport() {
    const moveText = movesPgn(pgnState.moves, comments, variantMoves, variantStartPly);
    const headerBlock = activePgn.split(/\r?\n\r?\n/)[0];
    const headers = headerBlock.startsWith("[") ? `${headerBlock}\n\n` : "";
    return `${headers}${moveText}`.trim();
  }

  function downloadExport() {
    const blob = new Blob([makeExport()], { type: "application/x-chess-pgn" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "analisis-chess-clau.pgn";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importFile(file?: File) {
    if (!file) return;
    loadText(await file.text());
  }

  const lineNumbers = Array.from({ length: Math.ceil(pgnState.moves.length / 2) }, (_, index) => ({
    number: index + 1,
    white: pgnState.moves[index * 2],
    black: pgnState.moves[index * 2 + 1],
  }));

  return (
    <section className="page-section analysis-page">
      <div className="page-heading-row">
        <div><p className="page-kicker">LABORATORIO PGN · SIN CUENTA</p><h1>Analizar</h1><p className="page-lede">Vuelve a cada decisión. Añade contexto antes de pedir ayuda al motor.</p></div>
        <label className="button button--outline file-import-button"><Icon name="upload" size={16} /> Importar archivo<input type="file" accept=".pgn,.txt" onChange={(event) => void importFile(event.target.files?.[0])} /></label>
      </div>

      <div className="pgn-import-row">
        <label className="pgn-input-label" htmlFor="pgn-input">PEGA UN PGN O UNA SECUENCIA DE JUGADAS</label>
        <textarea id="pgn-input" value={pgnInput} onChange={(event) => setPgnInput(event.target.value)} rows={2} placeholder="1. e4 e5 2. Nf3 Nc6" />
        <div className="pgn-actions"><span>{pgnState.moves.length} medias jugadas cargadas</span><button className="button button--primary" type="button" onClick={() => loadText(pgnInput)}>Cargar partida <Icon name="arrow" size={17} /></button></div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>

      <div className="analysis-workspace">
        <div className="analysis-board-column">
          <div className="board-topline"><span>POSICIÓN {currentPly} / {pgnState.moves.length}</span><span>{currentGameTurn === "w" ? "JUEGAN BLANCAS" : "JUEGAN NEGRAS"}</span></div>
          <ChessBoard
            key={`${currentFen}-${variantMode ? "variant" : "main"}`}
            fen={currentFen}
            interactive={variantMode}
            lastMove={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
            label="Tablero de análisis"
            onMove={playVariant}
          />
          <div className="analysis-nav-controls">
            <button className="icon-button" type="button" aria-label="Ir al inicio" onClick={() => { setVariantMode(false); setCurrentPly(0); }}><Icon name="undo" size={17} /></button>
            <button className="icon-button" type="button" aria-label="Jugada anterior" disabled={currentPly === 0 || variantMode} onClick={() => setCurrentPly((value) => Math.max(0, value - 1))}><Icon name="back" size={17} /></button>
            <span>{currentPly === 0 ? "Posición inicial" : `${Math.ceil(currentPly / 2)}${currentPly % 2 ? "..." : "."} ${pgnState.moves[currentPly - 1]?.san}`}</span>
            <button className="icon-button" type="button" aria-label="Jugada siguiente" disabled={currentPly >= pgnState.moves.length || variantMode} onClick={() => setCurrentPly((value) => Math.min(pgnState.moves.length, value + 1))}><Icon name="arrow" size={17} /></button>
            <button className="icon-button" type="button" aria-label="Ir al final" onClick={() => { setVariantMode(false); setCurrentPly(pgnState.moves.length); }}><Icon name="redo" size={17} /></button>
          </div>
          <div className="comment-editor">
            <label htmlFor="position-comment">COMENTARIO DE LA POSICIÓN</label>
            <textarea id="position-comment" rows={2} placeholder="¿Qué estabas calculando? ¿Qué plan te parece importante?" value={currentComment} onChange={(event) => setComments((current) => ({ ...current, [currentPly]: event.target.value }))} />
          </div>
          <div className="variation-controls">
            {variantMode ? (
              <><span>{variantMoves.length ? `Variante: ${variantPgn(variantMoves)}` : "Juega una alternativa en el tablero."}</span><button className="text-button" type="button" onClick={() => setVariantMode(false)}>Terminar variante</button></>
            ) : (
              <><span>{variantMoves.length ? `RAV guardada: ${variantPgn(variantMoves)}` : "Explora una alternativa desde esta jugada."}</span><button className="text-button" type="button" onClick={startVariation}>Nueva variante <Icon name="arrow" size={15} /></button></>
            )}
          </div>
        </div>

        <aside className="analysis-side-panel">
          <div className="side-panel-heading"><span>RECORRIDO</span><button className="text-button" type="button" onClick={downloadExport}><Icon name="download" size={15} /> Exportar</button></div>
          <div className="analysis-move-list">
            {lineNumbers.map((pair) => (
              <div className="analysis-move-pair" key={pair.number}>
                <span className="move-number">{pair.number}.</span>
                {[pair.white, pair.black].map((move, side) => {
                  const index = (pair.number - 1) * 2 + side;
                  if (!move) return <span key={side} />;
                  const review = reviewedMoves.find((item) => item.index === index);
                  return <button type="button" key={side} className={`${currentPly === index + 1 ? "is-current" : ""}${review ? ` review-${review.label.replace(/\s/g, "-").toLowerCase()}` : ""}`} onClick={() => { setVariantMode(false); setCurrentPly(index + 1); }}>
                    {move.san}{review && <i aria-label={review.label} title={review.label} />}
                  </button>;
                })}
              </div>
            ))}
            {!pgnState.moves.length && <p className="empty-moves">Carga una secuencia para empezar.</p>}
          </div>

          <div className="engine-review-block">
            <div className="side-panel-heading"><span>REVISIÓN DE JUGADAS</span><span>{reviewPositions.length ? `${reviewCount}/${pgnState.fens.length}` : "LOCAL"}</span></div>
            <p>Stockfish lite compara cada posición y propone una alternativa. El análisis usa tu dispositivo.</p>
            <button className={`button ${reviewRunning ? "button--quiet" : "button--primary"} button--wide`} type="button" onClick={() => void runReview()}>
              {reviewRunning ? "Detener análisis" : reviewPositions.length ? "Volver a analizar" : "Analizar partida"}<Icon name={reviewRunning ? "close" : "spark"} size={17} />
            </button>
            <span className="engine-status-text">{engineError || engineStatus}</span>
          </div>

          {reviewPositions.length > 1 && (
            <div className="evaluation-chart">
              <div className="evaluation-chart__heading"><span>EVALUACIÓN · VENTAJA BLANCA</span><span>{reviewPositions[reviewPositions.length - 1].score > 0 ? "+" : ""}{reviewPositions[reviewPositions.length - 1].score.toFixed(1)}</span></div>
              <svg viewBox="0 0 240 86" role="img" aria-label="Gráfica de evaluación de la partida" preserveAspectRatio="none">
                <line x1="0" y1="43" x2="240" y2="43" />
                <polyline points={graphPoints(reviewPositions, 240, 86)} />
              </svg>
            </div>
          )}
          {reviewedMoves.length > 0 && (
            <div className="reviewed-moves">
              <div className="side-panel-heading"><span>IDEAS PARA REVISAR</span><span>{reviewedMoves.length}</span></div>
              {reviewedMoves.slice(0, 8).map((item) => (
                <button type="button" key={`${item.index}-${item.move.san}`} onClick={() => { setVariantMode(false); setCurrentPly(item.index + 1); }} className="reviewed-move-row">
                  <span>{Math.floor(item.index / 2) + 1}{item.move.color === "b" ? "..." : "."} {item.move.san}</span><b>{item.label}</b>
                  <small>{item.bestMove ? `Alternativa: ${moveFromUci(new Chess(pgnState.fens[item.index]), item.bestMove)}` : ""}</small>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      <div className="saved-games-line"><div><p className="page-kicker">PARTIDAS DE ESTE DISPOSITIVO</p><strong>{savedGames.length} partidas guardadas</strong></div>
        {savedGames.length ? savedGames.slice(0, 3).map((game) => <button className="saved-game-link" type="button" key={game.id} onClick={() => { loadText(game.pgn); onOpenPgn(game.pgn); }}><span>{game.opponent} · {new Date(game.playedAt).toLocaleDateString("es-ES")}</span><small>{game.result} · {game.plies} medias jugadas</small></button>) : <span className="empty-saved">Las partidas terminadas aparecerán aquí.</span>}
      </div>
    </section>
  );
}