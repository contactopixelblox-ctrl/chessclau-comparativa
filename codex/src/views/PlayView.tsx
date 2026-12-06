import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Chess, type Move, type Square } from "chess.js";
import { ChessBoard } from "../components/ChessBoard";
import { Icon } from "../components/Icon";
import { engineDepth, StockfishClient } from "../engine/StockfishClient";
import type { AcademyProgress, SavedGame } from "../domain/types";
import { playMoveFeedback, vibrateMoveFeedback } from "../domain/feedback";

interface BotProfile {
  id: string;
  name: string;
  style: string;
  elo: number;
  skill: number;
  color: string;
}

const bots: BotProfile[] = [
  { id: "mila", name: "Mila", style: "paciente y amable", elo: 850, skill: 0, color: "#d79d68" },
  { id: "nando", name: "Nando", style: "sólido en el centro", elo: 1050, skill: 3, color: "#6b8d75" },
  { id: "bruna", name: "Bruna", style: "busca táctica", elo: 1250, skill: 6, color: "#ce7458" },
  { id: "ivo", name: "Ivo", style: "posicional", elo: 1450, skill: 9, color: "#72859c" },
  { id: "vega", name: "Vega", style: "calcula con calma", elo: 1650, skill: 13, color: "#9b78a8" },
  { id: "clau", name: "Clau", style: "versátil y exigente", elo: 1850, skill: 17, color: "#bd7745" },
];

interface PlayViewProps {
  progress: AcademyProgress;
  startPgn?: string | null;
  notify: (message: string) => void;
  onSaveGame: (game: SavedGame) => void;
}

function loadStartingGame(pgn?: string | null): Chess {
  const game = new Chess();
  if (!pgn) return game;
  try {
    game.loadPgn(pgn);
  } catch {
    return new Chess();
  }
  return game;
}

function parseUci(game: Chess, uci: string): Move | null {
  const match = uci.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
  if (!match) return null;
  try {
    return game.move({ from: match[1], to: match[2], promotion: match[3] });
  } catch {
    return null;
  }
}

function fallbackMove(fen: string, strength: number): Move | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (!moves.length) return null;
  const rated = moves
    .map((move) => {
      const center = Math.abs(3.5 - "abcdefgh".indexOf(move.to[0])) + Math.abs(3.5 - (Number(move.to[1]) - 1));
      const forcing = move.san.includes("+") || move.san.includes("#");
      return { move, score: (move.isCapture() ? 3 : 0) + (forcing ? 4 : 0) + (move.isKingsideCastle() || move.isQueensideCastle() ? 2 : 0) - center * 0.08 };
    })
    .sort((a, b) => b.score - a.score);
  const windowSize = Math.max(1, Math.ceil((21 - strength) / 4));
  return rated[Math.floor(Math.random() * Math.min(windowSize, rated.length))]?.move ?? moves[0];
}

export function PlayView({ progress, startPgn, notify, onSaveGame }: PlayViewProps) {
  const initialGame = useRef(loadStartingGame(startPgn));
  const gameRef = useRef(initialGame.current);
  const initialColor = initialGame.current.turn();
  const [fen, setFen] = useState(initialGame.current.fen());
  const [history, setHistory] = useState<Move[]>(initialGame.current.history({ verbose: true }));
  const [playerColor, setPlayerColor] = useState<"w" | "b">(initialColor);
  const [orientation, setOrientation] = useState<"white" | "black">(initialColor === "w" ? "white" : "black");
  const [bot, setBot] = useState(bots[0]);
  const [thinking, setThinking] = useState(false);
  const [engineStatus, setEngineStatus] = useState("Motor listo cuando empiece la partida");
  const [engineFailed, setEngineFailed] = useState(false);
  const [botError, setBotError] = useState<string | null>(null);
  const [scoreLabel, setScoreLabel] = useState("");
  const clientRef = useRef<StockfishClient | null>(null);
  const saveOnce = useRef(false);

  const gameOver = gameRef.current.isGameOver();
  const lastMove = history.length ? history[history.length - 1] : null;
  const turnLabel = gameOver
    ? gameRef.current.isCheckmate() ? `${gameRef.current.turn() === "w" ? "Negras" : "Blancas"} ganan por mate` : "Partida en tablas"
    : gameRef.current.turn() === playerColor ? "Tu turno" : `${bot.name} está pensando`;

  useEffect(() => {
    const client = new StockfishClient((message) => setEngineStatus(message));
    clientRef.current = client;
    const pauseWhenHidden = () => {
      if (document.hidden) client.stop();
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (gameOver || game.turn() === playerColor) return;
    let cancelled = false;
    setThinking(true);
    setBotError(null);
    const searchFen = fen;
    const client = clientRef.current;
    const options = { skill: bot.skill, elo: bot.elo, depth: engineDepth(progress.settings.engineProfile) };

    const makeBotMove = (uci: string | null) => {
      if (cancelled || gameRef.current.fen() !== searchFen) return;
      let played: Move | null = null;
      if (uci) played = parseUci(gameRef.current, uci);
      if (!played) {
        const fallback = fallbackMove(searchFen, bot.skill);
        if (fallback) played = parseUci(gameRef.current, `${fallback.from}${fallback.to}${fallback.promotion ?? ""}`);
        setEngineFailed(true);
        setBotError("El motor no respondió; esta jugada usa un modo local sencillo.");
      }
      if (!played) {
        setThinking(false);
        return;
      }
      playMoveFeedback(progress.settings.sound, played.isCapture());
      vibrateMoveFeedback(progress.settings.vibration);
      setScoreLabel(played.san);
      setThinking(false);
      syncGame();
    };

    if (!client) {
      makeBotMove(null);
    } else {
      client.search(searchFen, options).then((result) => makeBotMove(result?.bestMove ?? null)).catch(() => makeBotMove(null));
    }

    return () => {
      cancelled = true;
      client?.stop();
    };
  }, [fen, gameOver, playerColor, bot, progress.settings.engineProfile]);

  useEffect(() => {
    if (!gameOver || saveOnce.current || history.length === 0) return;
    saveOnce.current = true;
    const game = gameRef.current;
    const result = game.isCheckmate() ? game.turn() === "w" ? "0-1" : "1-0" : "1/2-1/2";
    onSaveGame({
      id: `game-${Date.now()}`,
      pgn: game.pgn(),
      result,
      opponent: bot.name,
      playedAt: new Date().toISOString(),
      plies: history.length,
    });
    notify("Partida guardada en este dispositivo.");
  }, [gameOver, history.length, bot.name, onSaveGame, notify]);

  function syncGame() {
    setFen(gameRef.current.fen());
    setHistory(gameRef.current.history({ verbose: true }));
  }

  function userMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (gameRef.current.turn() !== playerColor || gameRef.current.isGameOver()) return;
    try {
      const move = gameRef.current.move({ from, to, promotion });
      playMoveFeedback(progress.settings.sound, move.isCapture());
      vibrateMoveFeedback(progress.settings.vibration);
      setScoreLabel(move.san);
      syncGame();
    } catch {
      // The board filters illegal moves; this guard keeps malformed input harmless.
    }
  }

  function startNewGame() {
    gameRef.current = new Chess();
    saveOnce.current = false;
    setFen(gameRef.current.fen());
    setHistory([]);
    setPlayerColor("w");
    setOrientation("white");
    setScoreLabel("");
    setThinking(false);
    setBotError(null);
    setEngineFailed(false);
  }

  function takeBackTurn() {
    if (gameRef.current.isGameOver()) return;
    gameRef.current.undo();
    if (gameRef.current.turn() !== playerColor && gameRef.current.history().length) gameRef.current.undo();
    setScoreLabel("");
    syncGame();
  }

  function downloadPgn() {
    const blob = new Blob([gameRef.current.pgn()], { type: "application/x-chess-pgn" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "partida-chess-clau.pgn";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const movePairs = Array.from({ length: Math.ceil(history.length / 2) }, (_, index) => ({
    number: index + 1,
    white: history[index * 2]?.san,
    black: history[index * 2 + 1]?.san,
  }));

  return (
    <section className="page-section play-page">
      <div className="page-heading-row play-heading">
        <div><p className="page-kicker">PARTIDA LOCAL · SIN CUENTA</p><h1>Jugar</h1><p className="page-lede">Una rivalidad amable para entrenar a tu ritmo.</p></div>
        <button className="button button--outline new-game-button" type="button" onClick={startNewGame}><Icon name="rotate" size={17} /> Nueva partida</button>
      </div>

      <div className="game-layout">
        <div className="game-board-column">
          <div className="opponent-line">
            <span className="bot-avatar" style={{ "--bot-color": bot.color } as CSSProperties}><span>{bot.name.slice(0, 1)}</span></span>
            <div className="opponent-line__copy"><strong>{bot.name} <small>· ~{bot.elo} Elo</small></strong><span>{bot.style}</span></div>
            <span className={`turn-indicator${thinking ? " is-thinking" : ""}`}>{thinking && <i />} {turnLabel}</span>
          </div>
          <ChessBoard
            key={orientation}
            fen={fen}
            orientation={orientation}
            interactive={!gameOver && !thinking && gameRef.current.turn() === playerColor}
            lastMove={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
            onMove={userMove}
          />
          <div className="player-line">
            <span className="player-avatar"><Icon name="profile" size={19} /></span>
            <div className="opponent-line__copy"><strong>Tú</strong><span>{playerColor === "w" ? "Blancas" : "Negras"}</span></div>
            <button className="icon-button" type="button" aria-label="Girar tablero" title="Girar tablero" onClick={() => setOrientation((value) => value === "white" ? "black" : "white")}><Icon name="rotate" size={18} /></button>
          </div>
        </div>

        <aside className="game-side-panel" aria-label="Opciones de partida">
          <div className="game-control-block">
            <label className="select-label">ELIGE TU RIVAL
              <select value={bot.id} onChange={(event) => setBot(bots.find((item) => item.id === event.target.value) ?? bots[0])}>
                {bots.map((item) => <option key={item.id} value={item.id}>{item.name} · ~{item.elo} Elo</option>)}
              </select>
            </label>
            <div className="bot-description"><span className="bot-color-dot" style={{ background: bot.color }} /> {bot.style}</div>
          </div>

          <div className="move-list-block">
            <div className="side-panel-heading"><span>ANOTACIÓN</span><span>{history.length} jugadas</span></div>
            {history.length ? (
              <div className="move-list" aria-label="Historial de jugadas">
                {movePairs.map((pair) => (
                  <div className="move-pair" key={pair.number}>
                    <span className="move-number">{pair.number}.</span><span>{pair.white ?? ""}</span><span>{pair.black ?? ""}</span>
                  </div>
                ))}
              </div>
            ) : <p className="empty-moves">La primera jugada es tuya.</p>}
          </div>

          <div className="game-actions">
            <button className="button button--outline" type="button" disabled={!history.length || gameOver} onClick={takeBackTurn}><Icon name="undo" size={16} /> Deshacer turno</button>
            <button className="button button--outline" type="button" disabled={!history.length} onClick={downloadPgn}><Icon name="download" size={16} /> Exportar PGN</button>
          </div>

          <div className="engine-status-line"><span className={`engine-dot${engineFailed ? " is-fallback" : ""}`} /><span>{botError ?? engineStatus}</span></div>
          {scoreLabel && <div className="last-move-note">Última jugada: <strong>{scoreLabel}</strong></div>}
          {gameOver && <div className="game-result" role="status"><Icon name={gameRef.current.isCheckmate() ? "trophy" : "target"} size={20} /><p>{turnLabel}</p><button type="button" className="text-button" onClick={startNewGame}>Jugar otra vez <Icon name="arrow" size={16} /></button></div>}
        </aside>
      </div>
      <p className="game-footnote"><Icon name="lock" size={14} /> La partida y el motor se ejecutan en tu navegador. No se envían movimientos a un servidor.</p>
    </section>
  );
}