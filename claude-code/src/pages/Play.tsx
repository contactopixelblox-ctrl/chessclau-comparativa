import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board, { type MoveAttempt } from "@/components/Board";
import { Button, Card, Chip, PageHeader } from "@/components/ui";
import { BOTS, type Bot } from "@/lib/bots";
import { engine } from "@/lib/engine";
import { START_FEN, describeResult, parseUci } from "@/lib/chessUtil";
import { fx } from "@/lib/feedback";
import { finishEndgame, finishGame, saveGame } from "@/lib/actions";
import { gameFromMoves, writePgn } from "@/lib/pgn";
import { handoff, go, type PlayFrom } from "@/lib/handoff";
import { useStore } from "@/lib/store";
import { cn } from "@/utils/cn";

export default function Play() {
  const [setup, setSetup] = useState<{ bot: Bot; color: "w" | "b"; from?: PlayFrom; n: number } | null>(null);
  const [from] = useState<PlayFrom | undefined>(() => {
    const f = handoff.playFrom;
    handoff.playFrom = undefined;
    return f;
  });
  useEffect(() => {
    void engine.init();
    return () => engine.stop();
  }, []);

  if (setup) return <Game key={setup.n} bot={setup.bot} color={setup.color} from={setup.from} onExit={() => setSetup(null)} />;
  return <Lobby from={from} onStart={(bot, color) => setSetup({ bot, color, from, n: Date.now() })} />;
}

function Lobby({ from, onStart }: { from?: PlayFrom; onStart: (b: Bot, c: "w" | "b") => void }) {
  const [botId, setBotId] = useState(from ? "aura" : "marco");
  const [color, setColor] = useState<"w" | "b" | "r">(from ? from.side : "w");
  const bot = BOTS.find((b) => b.id === botId)!;
  return (
    <div>
      <PageHeader title="Jugar" subtitle={from ? `Práctica: ${from.title}` : "Elige un rival y juega contra el motor"} />
      {from && (
        <Card className="mb-3 border-brand/40 bg-brand/10 text-sm">
          Posición inicial personalizada. {from.goal && <b>Objetivo: {from.goal}.</b>}
        </Card>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Rival">
        {BOTS.map((b) => (
          <button
            key={b.id}
            role="radio"
            aria-checked={botId === b.id}
            onClick={() => setBotId(b.id)}
            className={cn("flex items-center gap-3 rounded-2xl border-2 bg-card p-3 text-left", botId === b.id ? "border-brand" : "border-line")}
          >
            <span className="text-3xl" aria-hidden>
              {b.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">
                {b.name} <span className="text-sm font-semibold text-muted">· {b.style}</span>
              </span>
              <span className="block text-sm text-muted">{b.bio}</span>
            </span>
            <span className="rounded-full bg-accent/30 px-2 py-1 text-sm font-bold">{b.elo >= 2400 ? "MAX" : `~${b.elo}`}</span>
          </button>
        ))}
      </div>
      {!from && (
        <div className="mt-4 flex gap-2" role="radiogroup" aria-label="Color">
          <Chip active={color === "w"} onClick={() => setColor("w")}>⚪ Blancas</Chip>
          <Chip active={color === "b"} onClick={() => setColor("b")}>⚫ Negras</Chip>
          <Chip active={color === "r"} onClick={() => setColor("r")}>🎲 Al azar</Chip>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">El Elo es aproximado: se logra limitando profundidad, tiempo y calidad de las jugadas del motor.</p>
      <Button className="mt-3 w-full" onClick={() => onStart(bot, color === "r" ? (Math.random() < 0.5 ? "w" : "b") : color)}>
        Empezar partida contra {bot.name}
      </Button>
    </div>
  );
}

function Game({ bot, color, from, onExit }: { bot: Bot; color: "w" | "b"; from?: PlayFrom; onExit: () => void }) {
  const startFen = from?.fen ?? START_FEN;
  const chess = useRef(new Chess(startFen));
  const [fen, setFen] = useState(startFen);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [thinking, setThinking] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [resigned, setResigned] = useState(false);
  const [kind, setKind] = useState(engine.kind);
  const reported = useRef(false);
  const alive = useRef(true);
  const profile = useStore((s) => s.settings.profile);
  const history = chess.current.history();

  useEffect(() => {
    alive.current = true;
    engine.setProfile(profile);
    const unsub = engine.subscribe(() => setKind(engine.kind));
    return () => {
      alive.current = false;
      unsub();
      engine.stop();
    };
  }, [profile]);

  const syncAfter = (m: { from: string; to: string; san: string }) => {
    setFen(chess.current.fen());
    setLast([m.from, m.to]);
    if (m.san.includes("+")) fx.check();
    const r = describeResult(chess.current);
    if (r) endGame(r);
  };

  const endGame = (text: string, byResign = false) => {
    setResult(text);
    if (reported.current) return;
    reported.current = true;
    const g = chess.current;
    const userWon = byResign ? false : g.isCheckmate() && g.turn() !== color;
    const outcome = byResign ? "loss" : userWon ? "win" : g.isCheckmate() ? "loss" : "draw";
    if (userWon) fx.win();
    if (from?.endgameId) finishEndgame(from.endgameId, from.title, outcome === "win" || (from.goal === "Tablas" && outcome === "draw"));
    else finishGame(outcome, bot.name);
    const pgnResult = byResign ? (color === "w" ? "0-1" : "1-0") : g.isCheckmate() ? (g.turn() === "w" ? "0-1" : "1-0") : "1/2-1/2";
    const moves = g.history();
    const names = color === "w" ? [`Tú`, bot.name] : [bot.name, `Tú`];
    const pgn = writePgn(gameFromMoves(moves, { White: names[0], Black: names[1], Date: new Date().toISOString().slice(0, 10).replace(/-/g, "."), Result: pgnResult }, startFen, pgnResult));
    saveGame({ id: `g-${Date.now()}`, at: Date.now(), pgn, white: names[0], black: names[1], result: pgnResult });
  };

  // Turno del bot
  useEffect(() => {
    if (result || chess.current.turn() === color) return;
    let cancelled = false;
    setThinking(true);
    (async () => {
      const g = chess.current;
      const t0 = Date.now();
      let uci: string | null = null;
      const moves = g.moves({ verbose: true });
      if (Math.random() < bot.blunder) {
        const m = moves[Math.floor(Math.random() * moves.length)];
        uci = m.from + m.to + (m.promotion ?? "");
      } else {
        const a = await engine.analyze(g.fen(), engine.botLimits(bot.elo));
        uci = a?.best ?? null;
      }
      if (cancelled || !alive.current || !uci) return;
      const wait = Math.max(0, 450 - (Date.now() - t0)); // ritmo humano mínimo
      setTimeout(() => {
        if (cancelled || !alive.current) return;
        try {
          const m = g.move(parseUci(uci!));
          m.captured ? fx.capture() : fx.move();
          setThinking(false);
          syncAfter(m);
        } catch {
          setThinking(false);
        }
      }, wait);
    })();
    return () => {
      cancelled = true;
    };
  }, [fen, result]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMove = (m: MoveAttempt) => {
    if (result || thinking) return;
    const mv = chess.current.move({ from: m.from, to: m.to, promotion: m.promotion });
    syncAfter(mv);
  };

  const takeback = () => {
    if (thinking || result) return;
    engine.stop();
    const g = chess.current;
    g.undo();
    if (g.turn() !== color && g.history().length) g.undo();
    setFen(g.fen());
    setLast(null);
  };

  const resign = () => {
    setResigned(true);
    endGame("Te has rendido.", true);
  };

  const review = () => {
    const pgn = writePgn(gameFromMoves(chess.current.history(), { White: color === "w" ? "Tú" : bot.name, Black: color === "w" ? bot.name : "Tú" }, startFen));
    handoff.analyze = { pgn };
    go("#/analyze");
  };

  const turnText = result ?? (chess.current.turn() === color ? "Tu turno" : `${bot.name} está pensando…`);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-3xl" aria-hidden>
          {bot.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold leading-tight">
            {bot.name} <span className="text-sm font-semibold text-muted">· {bot.elo >= 2400 ? "máx." : `~${bot.elo}`}</span>
          </p>
          <p className="truncate text-xs text-muted">
            “{result ? (resigned ? bot.quotes.win : chess.current.isCheckmate() ? (chess.current.turn() === color ? bot.quotes.win : bot.quotes.lose) : "Tablas, buena partida.") : bot.quotes.start}” · motor {kind === "stockfish" ? "Stockfish" : kind === "builtin" ? "básico (sin Stockfish)" : "cargando…"}
          </p>
        </div>
        <Button variant="ghost" className="min-h-11 px-3 text-sm" onClick={onExit}>
          Salir
        </Button>
      </div>
      <Board fen={fen} orientation={color} interactive={result || thinking ? false : color} onMove={onMove} lastMove={last} />
      <Card className="text-sm" role="status" aria-live="polite">
        <b>{turnText}</b>
        {thinking && <span className="ml-2 inline-block animate-pulse">♟</span>}
        {from?.goal && !result && <span className="block text-muted">Objetivo: {from.goal}</span>}
      </Card>
      <div className="max-h-24 overflow-y-auto rounded-xl border border-line bg-card p-2 text-sm" aria-label="Jugadas">
        {history.length === 0 ? (
          <span className="text-muted">Aún no hay jugadas.</span>
        ) : (
          history.map((h, i) => (
            <span key={i} className="mr-1.5 inline-block">
              {i % 2 === 0 && <span className="text-muted">{Math.floor(i / 2) + 1}.</span>} <b>{h}</b>
            </span>
          ))
        )}
      </div>
      {result ? (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={review}>🔍 Revisar partida</Button>
          <Button variant="ghost" onClick={onExit}>
            Nueva partida
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={takeback} disabled={thinking || history.length < 1}>
            ↩ Deshacer
          </Button>
          <Button variant="ghost" onClick={resign}>
            🏳 Rendirse
          </Button>
        </div>
      )}
    </div>
  );
}
