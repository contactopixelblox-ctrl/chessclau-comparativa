import { Chess } from "chess.js";
import { START_FEN } from "./chessUtil";

export interface PgnNode {
  id: number;
  san: string;
  uci: string;
  fen: string;
  comment?: string;
  nags: number[];
  children: PgnNode[];
  parent?: PgnNode;
}

export interface PgnGame {
  headers: Record<string, string>;
  root: PgnNode; // posición inicial (san vacío)
  result: string;
}

let counter = 0;
export function makeRoot(fen: string = START_FEN): PgnNode {
  return { id: ++counter, san: "", uci: "", fen, nags: [], children: [] };
}

/** Añade (o reutiliza) un hijo con esa jugada. Lanza si es ilegal. */
export function addMove(parent: PgnNode, move: string | { from: string; to: string; promotion?: string }): PgnNode {
  const g = new Chess(parent.fen);
  const m = g.move(move);
  const uci = m.from + m.to + (m.promotion ?? "");
  const existing = parent.children.find((c) => c.uci === uci);
  if (existing) return existing;
  const node: PgnNode = { id: ++counter, san: m.san, uci, fen: g.fen(), nags: [], children: [], parent };
  parent.children.push(node);
  return node;
}

export function mainline(root: PgnNode): PgnNode[] {
  const out: PgnNode[] = [];
  let n = root.children[0];
  while (n) {
    out.push(n);
    n = n.children[0];
  }
  return out;
}

export function deleteNode(node: PgnNode) {
  if (!node.parent) return;
  node.parent.children = node.parent.children.filter((c) => c !== node);
}

export function splitGames(text: string): string[] {
  const clean = text.replace(/\r/g, "").trim();
  if (!clean) return [];
  const parts = clean.split(/\n(?=\[Event ")/).map((p) => p.trim()).filter(Boolean);
  return parts.length ? parts : [clean];
}

const TOKEN = /\{[^}]*\}|;[^\n]*|\(|\)|\$\d+|\d+\.(?:\.\.)?|1-0|0-1|1\/2-1\/2|\*|[^\s(){}]+/g;

export function parsePgn(text: string): PgnGame {
  const headers: Record<string, string> = {};
  const body: string[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const m = /^\s*\[(\w+)\s+"(.*)"\]\s*$/.exec(line);
    if (m) headers[m[1]] = m[2];
    else body.push(line);
  }
  const startFen = headers.FEN && headers.SetUp !== "0" ? headers.FEN : START_FEN;
  try {
    new Chess(startFen);
  } catch {
    throw new Error("FEN inicial inválido en el PGN");
  }
  const root = makeRoot(startFen);
  let cur = root;
  const stack: PgnNode[] = [];
  let result = headers.Result ?? "*";
  const tokens = body.join("\n").match(TOKEN) ?? [];
  for (const tok of tokens) {
    if (tok[0] === "{") {
      const c = tok.slice(1, -1).trim();
      if (c) cur.comment = cur.comment ? cur.comment + " " + c : c;
    } else if (tok[0] === ";") {
      const c = tok.slice(1).trim();
      if (c) cur.comment = cur.comment ? cur.comment + " " + c : c;
    } else if (tok === "(") {
      if (!cur.parent) throw new Error("Variante mal colocada en el PGN");
      stack.push(cur);
      cur = cur.parent;
    } else if (tok === ")") {
      const back = stack.pop();
      if (!back) throw new Error("Paréntesis sin abrir en el PGN");
      cur = back;
    } else if (tok[0] === "$") {
      cur.nags.push(Number(tok.slice(1)));
    } else if (/^\d+\./.test(tok)) {
      continue;
    } else if (tok === "1-0" || tok === "0-1" || tok === "1/2-1/2" || tok === "*") {
      result = tok;
    } else {
      const san = tok.replace(/[!?]+$/, "");
      try {
        cur = addMove(cur, san);
      } catch {
        throw new Error(`Jugada ilegal o ilegible en el PGN: «${tok}»`);
      }
    }
  }
  if (!headers.Result) headers.Result = result;
  return { headers, root, result };
}

function moveLabel(node: PgnNode, forceNumber: boolean): string {
  const parentFen = node.parent!.fen.split(" ");
  const white = parentFen[1] === "w";
  const num = parentFen[5] ?? "1";
  if (white) return `${num}. ${node.san}`;
  return forceNumber ? `${num}... ${node.san}` : node.san;
}

function annotations(node: PgnNode): string {
  let s = "";
  for (const n of node.nags) s += ` $${n}`;
  if (node.comment) s += ` {${node.comment.replace(/[{}]/g, "")}}`;
  return s;
}

function writeFrom(parent: PgnNode, force: boolean): string {
  if (!parent.children.length) return "";
  const [main, ...vars] = parent.children;
  let out = moveLabel(main, force) + annotations(main);
  for (const v of vars) {
    out += ` (${moveLabel(v, true)}${annotations(v)}${writeFrom(v, false) ? " " + writeFrom(v, false) : ""})`;
  }
  const rest = writeFrom(main, vars.length > 0 || !!main.comment);
  return rest ? out + " " + rest : out;
}

export function writePgn(game: PgnGame): string {
  const h: Record<string, string> = { Event: "Partida Chess Clau", Site: "Chess Clau", Date: "????.??.??", White: "?", Black: "?", Result: game.result || "*", ...game.headers };
  if (game.root.fen !== START_FEN) {
    h.SetUp = "1";
    h.FEN = game.root.fen;
  }
  const order = ["Event", "Site", "Date", "Round", "White", "Black", "Result"];
  const keys = [...order.filter((k) => k in h), ...Object.keys(h).filter((k) => !order.includes(k))];
  const head = keys.map((k) => `[${k} "${h[k]}"]`).join("\n");
  const rootComment = game.root.comment ? `{${game.root.comment}} ` : "";
  return `${head}\n\n${rootComment}${writeFrom(game.root, false)} ${game.result || "*"}`.trim() + "\n";
}

/** Crea un PGN desde una lista de jugadas SAN/UCI jugadas desde el inicio (o un FEN). */
export function gameFromMoves(moves: string[], headers: Record<string, string> = {}, startFen: string = START_FEN, result = "*"): PgnGame {
  const root = makeRoot(startFen);
  let cur = root;
  for (const m of moves) cur = addMove(cur, m);
  return { headers: { ...headers }, root, result };
}
