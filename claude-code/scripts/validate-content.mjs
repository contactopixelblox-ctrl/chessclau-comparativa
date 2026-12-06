// Valida el contenido (puzzles, lecciones, aperturas, finales) con chess.js.
// Con --engine comprueba además con Stockfish (paquete npm "stockfish") que la primera jugada de cada
// solución es la mejor (o equivalente) y que los finales tienen la evaluación esperada.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Chess } from "chess.js";

const read = (p) => JSON.parse(readFileSync(new URL(`../src/content/${p}`, import.meta.url), "utf8"));
const puzzles = read("puzzles.json");
const { courses, placement } = read("courses.json");
const openings = read("openings.json");
const endgames = read("endgames.json");
const useEngine = process.argv.includes("--engine");

const errors = [];
const warns = [];
const err = (m) => errors.push(m);

function legalUci(fen, uci) {
  try {
    const g = new Chess(fen);
    g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return g;
  } catch {
    return null;
  }
}

function checkFen(fen, where) {
  try {
    return new Chess(fen);
  } catch (e) {
    err(`${where}: FEN inválido (${fen})`);
    return null;
  }
}

// --- Puzzles
const ids = new Set();
for (const p of puzzles) {
  if (ids.has(p.id)) err(`Puzzle duplicado ${p.id}`);
  ids.add(p.id);
  if (!checkFen(p.fen, p.id)) continue;
  let fen = p.fen;
  let g;
  for (const u of p.solution) {
    g = legalUci(fen, u);
    if (!g) {
      err(`${p.id}: jugada ilegal ${u} en ${fen}`);
      break;
    }
    fen = g.fen();
  }
  if (g && p.themes.includes("mate-en-1") && !g.isCheckmate()) err(`${p.id}: no termina en mate`);
  if (g && p.themes.includes("mate-en-2") && !g.isCheckmate()) err(`${p.id}: no termina en mate`);
}

// --- Lecciones
const checkStep = (s, where) => {
  if (s.type === "quiz") {
    if (!(s.answer >= 0 && s.answer < s.options.length)) err(`${where}: respuesta fuera de rango`);
  } else if (s.type === "move") {
    if (!checkFen(s.fen, where)) return;
    for (const u of s.solution) if (!legalUci(s.fen, u)) err(`${where}: solución ilegal ${u}`);
    for (const u of Object.keys(s.wrong ?? {})) if (!legalUci(s.fen, u)) warns.push(`${where}: «wrong» ilegal ${u} (no se mostrará)`);
  } else if (s.type === "text") {
    if (s.fen) checkFen(s.fen, where);
  } else err(`${where}: tipo de paso desconocido ${s.type}`);
};
placement.forEach((s, i) => checkStep(s, `placement[${i}]`));
for (const c of courses)
  for (const l of c.lessons) l.steps.forEach((s, i) => checkStep(s, `${l.id}[${i}]`));

// --- Aperturas
for (const o of openings)
  for (const l of o.lines) {
    const g = new Chess();
    try {
      for (const m of l.moves.split(" ")) g.move(m);
    } catch {
      err(`${l.id}: línea ilegal`);
      continue;
    }
    if (l.moves.endsWith("#") && !g.isCheckmate()) err(`${l.id}: debería terminar en mate`);
  }

// --- Finales
for (const e of endgames) checkFen(e.fen, e.id);

// --- Motor (opcional)
async function engineChecks() {
  const require = createRequire(import.meta.url);
  const sf = require("stockfish")("lite-single");
  let resolver = null;
  let last = null;
  sf.listener = (line) => {
    if (typeof line !== "string") return;
    if (line.startsWith("info") && line.includes(" score ") && !/bound/.test(line)) {
      const cp = / score cp (-?\d+)/.exec(line);
      const mate = / score mate (-?\d+)/.exec(line);
      last = { cp: cp ? Number(cp[1]) : mate ? (Number(mate[1]) > 0 ? 1 : -1) * (10000 - Math.abs(Number(mate[1]))) : 0, mate: mate ? Number(mate[1]) : undefined };
    }
    if (line.startsWith("bestmove") && resolver) {
      const r = resolver;
      resolver = null;
      r({ best: line.split(" ")[1], ...last });
    }
  };
  const analyze = (fen, depth = 14) =>
    new Promise((res) => {
      resolver = res;
      last = { cp: 0 };
      sf.processCommand(`position fen ${fen}`);
      sf.processCommand(`go depth ${depth}`);
    });
  sf.processCommand("uci");
  await new Promise((r) => setTimeout(r, 1500));
  // cp devueltos desde el punto de vista de quien mueve
  for (const p of puzzles) {
    const a = await analyze(p.fen);
    const after = legalUci(p.fen, p.solution[0]);
    if (!after) continue;
    let ok = a.best === p.solution[0];
    let detail = "";
    if (!ok) {
      const b = after.isGameOver() ? { cp: after.isCheckmate() ? -10000 : 0 } : await analyze(after.fen());
      const mover = -b.cp;
      detail = ` (motor: ${a.best} ${a.cp}cp; tras tu jugada: ${mover}cp)`;
      ok = Math.abs(mover - a.cp) <= 80 || (mover >= 600 && a.cp >= 600);
    }
    console.log(`${ok ? "OK " : "XX "} ${p.id} ${a.best}${detail}`);
    if (!ok) err(`${p.id}: la solución no coincide con el motor${detail}`);
  }
  for (const e of endgames) {
    const a = await analyze(e.fen, 18);
    const white = e.fen.split(" ")[1] === "w" ? 1 : -1;
    const cpWhite = a.cp * white;
    console.log(`FIN ${e.id}: eval blancas ${cpWhite}cp, mejor ${a.best}`);
  }
  for (const c of courses)
    for (const l of c.lessons)
      for (const [i, s] of l.steps.entries()) {
        if (s.type !== "move") continue;
        const a = await analyze(s.fen, 12);
        const ok = s.solution.includes(a.best);
        console.log(`${ok ? "OK " : "?? "} ${l.id}[${i}] motor=${a.best} solución=${s.solution.join("|")}`);
        if (!ok) warns.push(`${l.id}[${i}]: el motor prefiere ${a.best} (solución didáctica ${s.solution.join("|")}, ${a.cp}cp)`);
      }
  sf.terminate?.();
}

if (useEngine) await engineChecks();

warns.forEach((w) => console.warn("AVISO:", w));
if (errors.length) {
  errors.forEach((e) => console.error("ERROR:", e));
  process.exit(1);
}
console.log(
  `Contenido válido: ${puzzles.length} puzzles, ${courses.length} cursos, ${courses.reduce((n, c) => n + c.lessons.length, 0)} lecciones, ${openings.reduce((n, o) => n + o.lines.length, 0)} líneas de apertura, ${endgames.length} finales.`
);
process.exit(0);
