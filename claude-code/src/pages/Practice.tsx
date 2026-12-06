import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "@/components/Board";
import { Button, Card, Chip, Empty, PageHeader } from "@/components/ui";
import { OpeningDrill, PuzzleRunner, StepRunner } from "@/components/Runners";
import { DIFF_LABEL, THEME_LABEL, difficulty, endgames, findStep, openings, puzzles, type Opening, type OpeningLine, type Endgame } from "@/lib/content";
import { useStore } from "@/lib/store";
import { finishOpeningLine, finishPuzzle, finishReview } from "@/lib/actions";
import { dueCards, qualityFrom } from "@/lib/srs";
import { go, handoff } from "@/lib/handoff";
import { cn } from "@/utils/cn";

type Tab = "puzzles" | "repaso" | "aperturas" | "finales";

export default function Practice() {
  const [tab, setTab] = useState<Tab>("puzzles");
  const due = useStore((s) => dueCards(s.srs).length);
  const tabs: [Tab, string][] = [
    ["puzzles", "Puzzles"],
    ["repaso", `Repaso${due ? ` (${due})` : ""}`],
    ["aperturas", "Aperturas"],
    ["finales", "Finales"],
  ];
  return (
    <div>
      <PageHeader title="Practicar" subtitle="Táctica, repaso espaciado, aperturas y finales" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 shrink-0 rounded-full px-4 font-bold", tab === k ? "bg-brand text-brand-ink" : "border border-line bg-card")}>
            {l}
          </button>
        ))}
      </div>
      {tab === "puzzles" && <Puzzles />}
      {tab === "repaso" && <Review />}
      {tab === "aperturas" && <Openings />}
      {tab === "finales" && <Endgames />}
    </div>
  );
}

/* ───── Puzzles ───── */
function Puzzles() {
  const srs = useStore((s) => s.srs);
  const [theme, setTheme] = useState<string>("todos");
  const [diff, setDiff] = useState<number>(0);
  const [current, setCurrent] = useState<string | null>(null);
  const themes = useMemo(() => [...new Set(puzzles.flatMap((p) => p.themes))], []);
  const list = puzzles.filter((p) => (theme === "todos" || p.themes.includes(theme)) && (!diff || difficulty(p.rating) === diff)).sort((a, b) => a.rating - b.rating);

  if (current) {
    const p = puzzles.find((x) => x.id === current)!;
    const nextOne = () => {
      const unsolved = list.filter((x) => !srs[x.id] && x.id !== p.id);
      const idx = list.findIndex((x) => x.id === p.id);
      const n = unsolved[0] ?? list[(idx + 1) % list.length];
      setCurrent(n && n.id !== p.id ? n.id : null);
    };
    return (
      <div>
        <button className="mb-2 min-h-10 text-sm font-semibold text-brand" onClick={() => setCurrent(null)}>
          ← Lista de puzzles
        </button>
        <PuzzleRunner key={p.id} puzzle={p} onResult={(ok, m, h) => finishPuzzle(p.id, p.themes[0], ok, m, h, qualityFrom(ok, m, h), false)} onNext={nextOne} nextLabel="Siguiente puzzle" />
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4" aria-label="Filtrar por tema">
        <Chip active={theme === "todos"} onClick={() => setTheme("todos")}>Todos</Chip>
        {themes.map((t) => (
          <Chip key={t} active={theme === t} onClick={() => setTheme(t)}>
            {THEME_LABEL[t] ?? t}
          </Chip>
        ))}
      </div>
      <div className="flex gap-2" aria-label="Filtrar por dificultad">
        {[0, 1, 2, 3].map((d) => (
          <Chip key={d} active={diff === d} onClick={() => setDiff(d)}>
            {d === 0 ? "Cualquiera" : DIFF_LABEL[d as 1 | 2 | 3]}
          </Chip>
        ))}
      </div>
      {list.length === 0 && <Empty>No hay puzzles con esos filtros.</Empty>}
      <ul className="space-y-2">
        {list.map((p) => (
          <li key={p.id}>
            <button onClick={() => setCurrent(p.id)} className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-line bg-card p-3 text-left">
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold", srs[p.id] ? "bg-good text-white" : "bg-brand/15 text-brand")}>{srs[p.id] ? "✓" : "?"}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{p.title}</span>
                <span className="block text-xs text-muted">
                  {p.themes.map((t) => THEME_LABEL[t] ?? t).join(" · ")} · {DIFF_LABEL[difficulty(p.rating)]}
                </span>
              </span>
              <span className="text-sm text-muted">{p.rating}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Conjunto inicial de {puzzles.length} puzzles propios, verificados con chess.js y Stockfish. Más puzzles se pueden añadir editando src/content/puzzles.json.</p>
    </div>
  );
}

/* ───── Repaso espaciado ───── */
function Review() {
  const srs = useStore((s) => s.srs);
  const [queue, setQueue] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const dueNow = dueCards(srs);
  const upcoming = Object.values(srs).filter((c) => c.due > Date.now()).sort((a, b) => a.due - b.due)[0];

  if (queue) {
    if (pos >= queue.length)
      return (
        <Card className="space-y-3 text-center">
          <p className="text-3xl">🎉</p>
          <h2 className="text-xl font-extrabold">¡Repaso terminado!</h2>
          <p className="text-muted">Las tarjetas se programaron para volver cuando estés a punto de olvidarlas.</p>
          <Button className="w-full" onClick={() => setQueue(null)}>
            Volver
          </Button>
        </Card>
      );
    const id = queue[pos];
    const card = srs[id];
    const next = () => setPos(pos + 1);
    const label = <p className="mb-2 text-xs font-bold uppercase text-muted">Repaso {pos + 1}/{queue.length}</p>;
    if (card?.kind === "puzzle") {
      const p = puzzles.find((x) => x.id === id);
      if (p)
        return (
          <div>
            {label}
            <PuzzleRunner key={id} puzzle={p} onResult={(ok, m, h) => finishPuzzle(id, p.themes[0], ok, m, h, qualityFrom(ok, m, h), true)} onNext={next} />
          </div>
        );
    } else if (card?.kind === "opening") {
      for (const o of openings) {
        const l = o.lines.find((x) => x.id === id);
        if (l)
          return (
            <div>
              {label}
              <OpeningDrill key={id} opening={o} line={l} onResult={(ok, m) => finishReview("opening", id, o.name, ok, qualityFrom(ok, m, false))} onNext={next} />
            </div>
          );
      }
    } else {
      const f = findStep(id);
      if (f)
        return (
          <div>
            {label}
            <StepRunner key={id} step={f.step} onResult={(ok, first) => finishReview("concept", id, f.lesson.title, ok, ok ? (first ? 5 : 3) : 1)} onNext={next} />
          </div>
        );
    }
    return (
      <Card>
        Tarjeta no encontrada (contenido modificado). <Button className="mt-2 w-full" onClick={next}>Saltar</Button>
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      <Card className="text-center">
        <p className="text-4xl font-extrabold text-brand">{dueNow.length}</p>
        <p className="text-muted">{dueNow.length === 1 ? "tarjeta lista para repasar" : "tarjetas listas para repasar"}</p>
        <Button
          className="mt-3 w-full"
          disabled={!dueNow.length}
          onClick={() => {
            setQueue(dueNow.slice(0, 15).map((c) => c.id));
            setPos(0);
          }}
        >
          {dueNow.length ? "Empezar repaso" : "Todo al día ✓"}
        </Button>
      </Card>
      <Card className="text-sm text-muted">
        <b className="text-ink">¿Cómo funciona?</b> Cada puzzle, línea de apertura o concepto que aprendes se programa con un algoritmo de repetición espaciada (SM-2 simplificado): si aciertas, vuelve más tarde; si fallas, vuelve pronto.
        {upcoming && <p className="mt-2">Próxima tarjeta: {new Date(upcoming.due).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}.</p>}
        <p className="mt-2">Tarjetas en total: {Object.keys(srs).length}.</p>
      </Card>
    </div>
  );
}

/* ───── Aperturas ───── */
interface TNode {
  san: string;
  fen: string;
  uci: string;
  children: TNode[];
  lines: OpeningLine[];
}
function buildTree(o: Opening): TNode {
  const root: TNode = { san: "", fen: new Chess().fen(), uci: "", children: [], lines: [] };
  for (const l of o.lines) {
    const g = new Chess();
    let cur = root;
    for (const san of l.moves.split(" ")) {
      const m = g.move(san);
      let child = cur.children.find((c) => c.san === m.san);
      if (!child) {
        child = { san: m.san, fen: g.fen(), uci: m.from + m.to, children: [], lines: [] };
        cur.children.push(child);
      }
      child.lines.push(l);
      cur = child;
    }
  }
  return root;
}

function Openings() {
  const [open, setOpen] = useState<Opening | null>(null);
  const [drill, setDrill] = useState<OpeningLine | null>(null);
  const srs = useStore((s) => s.srs);
  if (open && drill)
    return (
      <div>
        <button className="mb-2 min-h-10 text-sm font-semibold text-brand" onClick={() => setDrill(null)}>
          ← {open.name}
        </button>
        <OpeningDrill key={drill.id} opening={open} line={drill} onResult={(ok, m) => finishOpeningLine(drill.id, open.name, ok, qualityFrom(ok, m, false))} onNext={() => setDrill(null)} nextLabel="Terminar" />
      </div>
    );
  if (open) return <OpeningDetail o={open} onBack={() => setOpen(null)} onDrill={setDrill} />;
  return (
    <div className="space-y-2">
      {(["w", "b"] as const).map((side) => (
        <section key={side}>
          <h2 className="mb-2 mt-2 text-sm font-bold uppercase tracking-wide text-muted">{side === "w" ? "Repertorio con blancas" : "Repertorio con negras"}</h2>
          {openings
            .filter((o) => o.side === side)
            .map((o) => {
              const learned = o.lines.filter((l) => srs[l.id]).length;
              return (
                <button key={o.id} onClick={() => setOpen(o)} className="mb-2 w-full rounded-2xl border border-line bg-card p-4 text-left shadow-sm">
                  <p className="font-extrabold">
                    {o.name} <span className="text-xs font-semibold text-muted">{o.eco}</span>
                  </p>
                  <p className="text-sm text-muted">{o.idea}</p>
                  <p className="mt-1 text-xs font-semibold text-brand">
                    {learned}/{o.lines.length} líneas practicadas
                  </p>
                </button>
              );
            })}
        </section>
      ))}
    </div>
  );
}

function OpeningDetail({ o, onBack, onDrill }: { o: Opening; onBack: () => void; onDrill: (l: OpeningLine) => void }) {
  const tree = useMemo(() => buildTree(o), [o]);
  const [node, setNode] = useState<TNode>(tree);
  const [path, setPath] = useState<TNode[]>([]);
  const choose = (n: TNode) => {
    setNode(n);
    setPath([...path, n]);
  };
  const back = () => {
    const p = path.slice(0, -1);
    setPath(p);
    setNode(p[p.length - 1] ?? tree);
  };
  const lines = node.lines.length ? node.lines : o.lines;
  return (
    <div className="space-y-3">
      <button onClick={onBack} className="min-h-10 text-sm font-semibold text-brand">
        ← Aperturas
      </button>
      <h2 className="text-xl font-extrabold">{o.name}</h2>
      <Card className="text-sm">
        <p>
          <b>Idea:</b> {o.idea}
        </p>
        <p className="mt-2 font-bold">Plan</p>
        <ul className="list-disc pl-5">{o.plan.map((p) => <li key={p}>{p}</li>)}</ul>
        <p className="mt-2 font-bold text-danger">Errores frecuentes</p>
        <ul className="list-disc pl-5">{o.mistakes.map((p) => <li key={p}>{p}</li>)}</ul>
      </Card>
      <h3 className="font-bold">Árbol de variantes</h3>
      <Board fen={node.fen} orientation={o.side} lastMove={node.uci ? [node.uci.slice(0, 2), node.uci.slice(2, 4)] : null} />
      <div className="flex flex-wrap items-center gap-2" aria-label="Jugadas de la línea actual">
        <span className="text-sm text-muted">{path.length ? path.map((n) => n.san).join(" ") : "Posición inicial"}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {path.length > 0 && (
          <Button variant="ghost" className="min-h-11" onClick={back}>
            ↩ Atrás
          </Button>
        )}
        {node.children.map((c) => (
          <Button key={c.san} variant="soft" className="min-h-11" onClick={() => choose(c)}>
            {c.san}
          </Button>
        ))}
        {node.children.length === 0 && path.length > 0 && <span className="self-center text-sm text-muted">Fin de la línea.</span>}
      </div>
      <h3 className="font-bold">Líneas {node.lines.length ? "de esta rama" : "del repertorio"}</h3>
      {lines.map((l) => (
        <Card key={l.id}>
          <p className="font-bold">
            {l.name} {l.trap && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs text-black">Trampa</span>}
          </p>
          <p className="my-1 text-xs text-muted">{l.moves}</p>
          <p className="text-sm">{l.idea}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button className="min-h-11 text-sm" onClick={() => onDrill(l)}>
              Practicar
            </Button>
            <Button
              variant="ghost"
              className="min-h-11 text-sm"
              onClick={() => {
                const g = new Chess();
                l.moves.split(" ").forEach((m) => g.move(m));
                handoff.playFrom = { fen: g.fen(), side: o.side, title: `${o.name} · ${l.name}` };
                go("#/play");
              }}
            >
              Jugar desde aquí
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ───── Finales ───── */
function Endgames() {
  const [sel, setSel] = useState<Endgame | null>(null);
  const srs = useStore((s) => s.srs);
  if (sel)
    return (
      <div className="space-y-3">
        <button onClick={() => setSel(null)} className="min-h-10 text-sm font-semibold text-brand">
          ← Finales
        </button>
        <h2 className="text-xl font-extrabold">{sel.name}</h2>
        <Board fen={sel.fen} orientation={sel.side} />
        <Card className="text-sm">
          <p>
            <b>Objetivo:</b> {sel.goal}
          </p>
          <p className="mt-2">{sel.explain}</p>
          <ul className="mt-2 list-disc pl-5">{sel.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </Card>
        <Button
          className="w-full"
          onClick={() => {
            handoff.playFrom = { fen: sel.fen, side: sel.side, title: sel.name, endgameId: sel.id, goal: sel.goal.startsWith("Tablas") ? "Tablas" : sel.goal };
            go("#/play");
          }}
        >
          Practicar contra el motor
        </Button>
      </div>
    );
  return (
    <div className="space-y-2">
      {endgames.map((e) => (
        <button key={e.id} onClick={() => setSel(e)} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-4 text-left shadow-sm">
          <span className="text-2xl">{srs[e.id] ? "✅" : "♚"}</span>
          <span className="flex-1">
            <span className="block font-extrabold">{e.name}</span>
            <span className="block text-sm text-muted">{e.goal}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
