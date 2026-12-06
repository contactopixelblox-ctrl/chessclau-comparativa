import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board, { type MoveAttempt } from "./Board";
import { Button, Card, Mascot, Chip } from "./ui";
import { applyUci, moveToUci, parseUci, uciToSan } from "@/lib/chessUtil";
import { THEME_LABEL, difficulty, DIFF_LABEL, type Opening, type OpeningLine, type Puzzle, type Step } from "@/lib/content";
import { fx } from "@/lib/feedback";
import { cn } from "@/utils/cn";

const turnOf = (fen: string): "w" | "b" => (fen.split(" ")[1] === "b" ? "b" : "w");
const sideName = (c: "w" | "b") => (c === "w" ? "blancas" : "negras");

/* ───────────── Puzzle ───────────── */
export function PuzzleRunner({
  puzzle,
  onResult,
  onNext,
  nextLabel = "Siguiente",
}: {
  puzzle: Puzzle;
  onResult: (ok: boolean, mistakes: number, hinted: boolean) => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  const lines = useMemo(() => [puzzle.solution, ...(puzzle.alts ?? [])], [puzzle]);
  const [fen, setFen] = useState(puzzle.fen);
  const [idx, setIdx] = useState(0);
  const [cands, setCands] = useState(lines);
  const [mistakes, setMistakes] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [status, setStatus] = useState<"play" | "solved" | "failed">("play");
  const [msg, setMsg] = useState("");
  const [last, setLast] = useState<[string, string] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const side = turnOf(puzzle.fen);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = (ok: boolean) => {
    setStatus(ok ? "solved" : "failed");
    if (ok) fx.win();
    onResult(ok, mistakes, hinted);
  };

  const onMove = (m: MoveAttempt) => {
    if (status !== "play") return;
    const uci = moveToUci(m);
    const next = cands.filter((l) => l[idx] === uci);
    if (!next.length) {
      setMistakes((x) => x + 1);
      fx.bad();
      setMsg("Esa no es la jugada. Vuelve a mirar la posición.");
      return;
    }
    const after = applyUci(fen, uci)!;
    setFen(after.fen);
    setLast([m.from, m.to]);
    setCands(next);
    setMsg("");
    const line = next[0];
    if (idx + 1 >= line.length) return finish(true);
    timer.current = setTimeout(() => {
      const reply = line[idx + 1];
      const r = applyUci(after.fen, reply)!;
      setFen(r.fen);
      const p = parseUci(reply);
      setLast([p.from, p.to]);
      fx.move();
      setIdx(idx + 2);
      if (idx + 2 >= line.length) finish(true);
    }, 450);
    setIdx(idx + 1);
  };

  const expected = cands[0][idx];
  const arrows = (hinted || status === "failed") && status !== "solved" && expected ? [{ from: expected.slice(0, 2), to: expected.slice(2, 4) }] : [];
  const d = difficulty(puzzle.rating);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold">{puzzle.title}</span>
        <span className="rounded-full bg-accent/25 px-2 py-0.5 font-semibold">{DIFF_LABEL[d]}</span>
        {puzzle.themes.map((t) => (
          <span key={t} className="rounded-full bg-brand/15 px-2 py-0.5 font-semibold text-brand">
            {THEME_LABEL[t] ?? t}
          </span>
        ))}
      </div>
      <Board fen={fen} orientation={side} interactive={status === "play" ? side : false} onMove={onMove} lastMove={last} arrows={arrows} />
      <Card className="flex items-center gap-3">
        <Mascot size={44} mood={status === "solved" ? "cheer" : status === "failed" ? "sad" : mistakes ? "think" : "happy"} />
        <div className="text-sm" aria-live="polite">
          {status === "play" && (
            <>
              <b>Juegan las {sideName(side)}.</b> {msg || "Encuentra la mejor jugada."}
            </>
          )}
          {status === "solved" && (
            <>
              <b className="text-good">¡Correcto!</b> {puzzle.explain}
            </>
          )}
          {status === "failed" && (
            <>
              <b className="text-danger">Esta era la solución:</b> {uciToSan(puzzle.fen, puzzle.solution[0])}. {puzzle.explain}
            </>
          )}
        </div>
      </Card>
      {status === "play" ? (
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setHinted(true)} disabled={hinted}>
            💡 Pista
          </Button>
          <Button variant="ghost" className="flex-1" onClick={() => finish(false)} disabled={mistakes < 2 && !hinted}>
            Ver solución
          </Button>
        </div>
      ) : (
        <Button className="w-full" onClick={onNext}>
          {nextLabel}
        </Button>
      )}
    </div>
  );
}

/* ───────────── Paso de lección / tarjeta de concepto ───────────── */
export function StepRunner({
  step,
  onResult,
  onNext,
  nextLabel = "Continuar",
}: {
  step: Step;
  onResult?: (ok: boolean, firstTry: boolean) => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  if (step.type === "text") return <TextStep step={step} onNext={onNext} nextLabel={nextLabel} />;
  if (step.type === "quiz") return <QuizStep step={step} onResult={onResult} onNext={onNext} nextLabel={nextLabel} />;
  return <MoveStep step={step} onResult={onResult} onNext={onNext} nextLabel={nextLabel} />;
}

function TextStep({ step, onNext, nextLabel }: { step: Extract<Step, { type: "text" }>; onNext: () => void; nextLabel: string }) {
  return (
    <div className="space-y-3">
      <Card>
        <h2 className="text-lg font-extrabold">{step.title}</h2>
        <p className="mt-2 leading-relaxed">{step.body}</p>
      </Card>
      {step.fen && (
        <Board fen={step.fen} orientation={turnOf(step.fen)} arrows={(step.arrows ?? []).map(([from, to]) => ({ from, to }))} marks={step.marks} />
      )}
      <Button className="w-full" onClick={onNext}>
        {nextLabel}
      </Button>
    </div>
  );
}

function QuizStep({ step, onResult, onNext, nextLabel }: { step: Extract<Step, { type: "quiz" }>; onResult?: (ok: boolean, f: boolean) => void; onNext: () => void; nextLabel: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  return (
    <div className="space-y-3">
      <Card>
        <h2 className="text-lg font-extrabold">{step.q}</h2>
      </Card>
      <div className="space-y-2" role="radiogroup" aria-label="Opciones">
        {step.options.map((o, i) => {
          const isRight = i === step.answer;
          return (
            <button
              key={o}
              role="radio"
              aria-checked={picked === i}
              disabled={answered}
              onClick={() => {
                setPicked(i);
                isRight ? fx.good() : fx.bad();
                onResult?.(isRight, isRight);
              }}
              className={cn(
                "min-h-14 w-full rounded-xl border-2 px-4 py-3 text-left font-semibold",
                !answered && "border-line bg-card active:scale-[0.98]",
                answered && isRight && "border-good bg-good/15",
                answered && picked === i && !isRight && "border-danger bg-danger/10"
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
      {answered && (
        <Card className="slide-up">
          <b className={picked === step.answer ? "text-good" : "text-danger"}>{picked === step.answer ? "¡Correcto!" : "No exactamente."}</b> {step.why}
        </Card>
      )}
      {answered && (
        <Button className="w-full" onClick={onNext}>
          {nextLabel}
        </Button>
      )}
    </div>
  );
}

function MoveStep({ step, onResult, onNext, nextLabel }: { step: Extract<Step, { type: "move" }>; onResult?: (ok: boolean, f: boolean) => void; onNext: () => void; nextLabel: string }) {
  const side = turnOf(step.fen);
  const [fen, setFen] = useState(step.fen);
  const [mistakes, setMistakes] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [last, setLast] = useState<[string, string] | null>(null);

  const onMove = (m: MoveAttempt) => {
    if (done) return;
    const uci = moveToUci(m);
    if (step.solution.includes(uci)) {
      setFen(applyUci(step.fen, uci)!.fen);
      setLast([m.from, m.to]);
      setDone(true);
      setMsg(null);
      fx.good();
      onResult?.(true, mistakes === 0);
    } else {
      setMistakes((x) => x + 1);
      fx.bad();
      setMsg(step.wrong?.[uci] ?? `${m.san} no cumple el objetivo. Vuelve a leerlo y mira qué ataca cada pieza.`);
    }
  };

  const first = step.solution[0];
  const showHint = mistakes >= 2 && !done;
  const arrows = done
    ? (step.arrows ?? []).map(([from, to]) => ({ from, to }))
    : showHint
      ? [{ from: first.slice(0, 2), to: first.slice(2, 4) }]
      : [];

  return (
    <div className="space-y-3">
      <Card>
        <p className="text-xs font-bold uppercase tracking-wide text-brand">Ejercicio · juegan las {sideName(side)}</p>
        <h2 className="mt-1 text-lg font-extrabold">{step.goal}</h2>
      </Card>
      <Board fen={fen} orientation={side} interactive={done ? false : side} onMove={onMove} lastMove={last} arrows={arrows} />
      <div aria-live="polite" className="space-y-2">
        {msg && (
          <Card className="slide-up border-danger/40">
            <b className="text-danger">Casi.</b> {msg}
            {mistakes >= 2 && step.mistake && (
              <p className="mt-2 text-sm text-muted">
                <b>Error común:</b> {step.mistake}
              </p>
            )}
          </Card>
        )}
        {done && (
          <Card className="slide-up border-good/50">
            <b className="text-good">¡Muy bien!</b> {step.explain}
          </Card>
        )}
      </div>
      {done ? (
        <Button className="w-full" onClick={onNext}>
          {nextLabel}
        </Button>
      ) : (
        mistakes >= 3 && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setDone(true);
              setFen(applyUci(step.fen, first)!.fen);
              setMsg(null);
              onResult?.(false, false);
            }}
          >
            Mostrar la solución
          </Button>
        )
      )}
    </div>
  );
}

/* ───────────── Práctica de línea de apertura ───────────── */
export function OpeningDrill({
  opening,
  line,
  onResult,
  onNext,
  nextLabel = "Siguiente",
}: {
  opening: Opening;
  line: OpeningLine;
  onResult: (ok: boolean, mistakes: number) => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  const seq = useMemo(() => {
    const g = new Chess();
    const out: { san: string; uci: string; fen: string }[] = [];
    for (const san of line.moves.split(" ")) {
      const m = g.move(san);
      out.push({ san: m.san, uci: m.from + m.to + (m.promotion ?? ""), fen: g.fen() });
    }
    return out;
  }, [line]);
  const [step, setStep] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [msg, setMsg] = useState("");
  const [reported, setReported] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mine = opening.side;
  const fen = step === 0 ? new Chess().fen() : seq[step - 1].fen;
  const finished = step >= seq.length;
  const myTurn = turnOf(fen) === mine;

  useEffect(() => {
    if (finished) {
      if (!reported) {
        setReported(true);
        fx.win();
        onResult(mistakes < 3, mistakes);
      }
      return;
    }
    if (!myTurn) {
      timer.current = setTimeout(() => {
        fx.move();
        setStep((s) => s + 1);
      }, 550);
      return () => clearTimeout(timer.current);
    }
  }, [step, myTurn, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMove = (m: MoveAttempt) => {
    if (finished || !myTurn) return;
    if (moveToUci(m) === seq[step].uci) {
      setMsg("");
      setStep(step + 1);
    } else {
      setMistakes((x) => x + 1);
      fx.bad();
      setMsg(mistakes >= 1 ? `En esta línea se juega ${seq[step].san}.` : "Esa no es la jugada del repertorio. Recuerda el plan de la apertura.");
    }
  };

  const arrows = mistakes >= 2 && !finished && myTurn ? [{ from: seq[step].uci.slice(0, 2), to: seq[step].uci.slice(2, 4) }] : [];
  const last: [string, string] | null = step > 0 ? [seq[step - 1].uci.slice(0, 2), seq[step - 1].uci.slice(2, 4)] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold">
          {opening.name} · {line.name}
        </span>
        {line.trap && <Chip active>Trampa</Chip>}
      </div>
      <Board fen={fen} orientation={mine} interactive={finished ? false : mine} onMove={onMove} lastMove={last} arrows={arrows} />
      <Card aria-live="polite" className="text-sm">
        {finished ? (
          <>
            <b className="text-good">¡Línea completada!</b> {line.idea}
          </>
        ) : (
          <>
            <b>Juegas con {sideName(mine)}.</b> {msg || (myTurn ? "Tu turno: juega la línea del repertorio." : "Responde el rival…")}
          </>
        )}
      </Card>
      {finished && (
        <Button className="w-full" onClick={onNext}>
          {nextLabel}
        </Button>
      )}
    </div>
  );
}
