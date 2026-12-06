import { useMemo, useRef, useState, useCallback } from "react";
import { Chess, type Move } from "chess.js";
import { PieceShape } from "./Pieces";
import { PIECE_NAME } from "@/lib/chessUtil";
import { fx } from "@/lib/feedback";
import { useStore } from "@/lib/store";

export interface BoardArrow {
  from: string;
  to: string;
  color?: string;
}
export interface MoveAttempt {
  from: string;
  to: string;
  promotion?: string;
  san: string;
  captured: boolean;
}
interface Props {
  fen: string;
  orientation?: "w" | "b";
  /** Quién puede mover desde este tablero. */
  interactive?: "w" | "b" | "both" | false;
  onMove?: (m: MoveAttempt) => void;
  lastMove?: [string, string] | null;
  arrows?: BoardArrow[];
  marks?: string[];
  coords?: boolean;
  label?: string;
}

const FILES = "abcdefgh";

function sqToXY(sq: string, o: "w" | "b") {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]) - 1;
  return o === "w" ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}
function xyToSq(x: number, y: number, o: "w" | "b") {
  const f = o === "w" ? x : 7 - x;
  const r = o === "w" ? 7 - y : y;
  return FILES[f] + (r + 1);
}

export default function Board({ fen, orientation = "w", interactive = false, onMove, lastMove, arrows = [], marks = [], coords, label }: Props) {
  const coordsSetting = useStore((st) => st.settings.coords);
  const showCoords = coords ?? coordsSetting;
  const game = useMemo(() => new Chess(fen), [fen]);
  const svgRef = useRef<SVGSVGElement>(null);
  const cellRefs = useRef<Record<string, SVGGElement | null>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ sq: string; x: number; y: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [focusSq, setFocusSq] = useState("e2");
  const [hasFocus, setHasFocus] = useState(false);

  const board = useMemo(() => {
    const map: Record<string, { type: string; color: "w" | "b" }> = {};
    for (const row of game.board()) for (const p of row) if (p) map[p.square] = { type: p.type, color: p.color };
    return map;
  }, [game]);

  const targets = useMemo(() => {
    const m = new Map<string, Move[]>();
    if (selected) for (const mv of game.moves({ square: selected as never, verbose: true })) m.set(mv.to, [...(m.get(mv.to) ?? []), mv]);
    return m;
  }, [game, selected]);

  const kingInCheck = game.inCheck() ? Object.entries(board).find(([, p]) => p.type === "k" && p.color === game.turn())?.[0] : undefined;

  const canMove = useCallback(
    (sq: string) => {
      const p = board[sq];
      return !!p && !!interactive && p.color === game.turn() && (interactive === "both" || interactive === p.color);
    },
    [board, game, interactive]
  );

  const attempt = (from: string, to: string) => {
    const options = game.moves({ square: from as never, verbose: true }).filter((m) => m.to === to);
    setSelected(null);
    if (!options.length) return;
    if (options.some((m) => m.promotion)) {
      setPromo({ from, to });
      return;
    }
    const m = options[0];
    m.captured ? fx.capture() : fx.move();
    onMove?.({ from, to, san: m.san, captured: !!m.captured });
  };

  const finishPromo = (p: string) => {
    if (!promo) return;
    const m = game.moves({ verbose: true }).find((x) => x.from === promo.from && x.to === promo.to && x.promotion === p);
    setPromo(null);
    if (m) onMove?.({ from: promo.from, to: promo.to, promotion: p, san: m.san, captured: !!m.captured });
  };

  const squareAt = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const x = Math.min(7, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 8)));
    const y = Math.min(7, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * 8)));
    return { sq: xyToSq(x, y, orientation), fx: ((e.clientX - r.left) / r.width) * 8, fy: ((e.clientY - r.top) / r.height) * 8 };
  };

  const activate = (sq: string): boolean => {
    if (!interactive) return false;
    if (selected && targets.has(sq)) {
      attempt(selected, sq);
      return false;
    }
    if (canMove(sq)) {
      setSelected(sq === selected ? null : sq);
      return true;
    }
    setSelected(null);
    return false;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (promo) return;
    const { sq, fx: x, fy: y } = squareAt(e);
    setFocusSq(sq);
    const startDrag = activate(sq);
    if (startDrag || (canMove(sq) && selected === sq)) {
      svgRef.current?.setPointerCapture(e.pointerId);
      setDrag({ sq, x, y, moved: false });
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const { fx: x, fy: y } = squareAt(e);
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - drag.x, y - drag.y) > 0.15 });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const { sq } = squareAt(e);
    const d = drag;
    setDrag(null);
    if (d.moved && sq !== d.sq && game.moves({ square: d.sq as never, verbose: true }).some((m) => m.to === sq)) attempt(d.sq, sq);
  };

  const onKey = (e: React.KeyboardEvent, sq: string) => {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]);
    let nf = f;
    let nr = r;
    if (e.key === "ArrowRight") nf += orientation === "w" ? 1 : -1;
    else if (e.key === "ArrowLeft") nf += orientation === "w" ? -1 : 1;
    else if (e.key === "ArrowUp") nr += orientation === "w" ? 1 : -1;
    else if (e.key === "ArrowDown") nr += orientation === "w" ? -1 : 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(sq);
      return;
    } else if (e.key === "Escape") {
      setSelected(null);
      return;
    } else return;
    e.preventDefault();
    if (nf < 0 || nf > 7 || nr < 1 || nr > 8) return;
    const next = FILES[nf] + nr;
    setFocusSq(next);
    cellRefs.current[next]?.focus();
  };

  const cells = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const sq = xyToSq(x, y, orientation);
      const dark = (x + y) % 2 === 1;
      const piece = board[sq];
      const isTarget = targets.has(sq);
      const isLast = lastMove?.includes(sq);
      const desc = `${sq}, ${piece ? `${PIECE_NAME[piece.type]} ${piece.color === "w" ? "blanco" : "negro"}` : "vacía"}${selected === sq ? ", seleccionada" : ""}${isTarget ? ", destino legal" : ""}`;
      cells.push(
        <g
          key={sq}
          ref={(el) => {
            cellRefs.current[sq] = el;
          }}
          role="button"
          aria-label={desc}
          tabIndex={focusSq === sq ? 0 : -1}
          onFocus={() => {
            setHasFocus(true);
            setFocusSq(sq);
          }}
          onBlur={() => setHasFocus(false)}
          onKeyDown={(e) => onKey(e, sq)}
          style={{ outline: "none" }}
        >
          <rect x={x} y={y} width={1} height={1} fill={dark ? "var(--sq-dark)" : "var(--sq-light)"} />
          {isLast && <rect x={x} y={y} width={1} height={1} fill="rgba(246,183,60,0.5)" />}
          {marks.includes(sq) && <rect x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} fill="rgba(59,130,246,0.35)" stroke="rgba(37,99,235,0.9)" strokeWidth={0.05} />}
          {selected === sq && <rect x={x} y={y} width={1} height={1} fill="rgba(80,160,255,0.45)" />}
          {kingInCheck === sq && <circle cx={x + 0.5} cy={y + 0.5} r={0.55} fill="rgba(220,38,38,0.55)" />}
          {showCoords && x === 0 && (
            <text x={x + 0.04} y={y + 0.2} fontSize={0.2} fontWeight={700} fill={dark ? "var(--sq-light)" : "var(--sq-dark)"}>
              {sq[1]}
            </text>
          )}
          {showCoords && y === 7 && (
            <text x={x + 0.82} y={y + 0.95} fontSize={0.2} fontWeight={700} fill={dark ? "var(--sq-light)" : "var(--sq-dark)"}>
              {sq[0]}
            </text>
          )}
          {hasFocus && focusSq === sq && <rect x={x + 0.03} y={y + 0.03} width={0.94} height={0.94} fill="none" stroke="#f0a91f" strokeWidth={0.07} />}
        </g>
      );
    }

  const pieces = Object.entries(board).map(([sq, p]) => {
    const { x, y } = sqToXY(sq, orientation);
    const dragging = drag?.moved && drag.sq === sq;
    const px = dragging ? drag!.x - 0.5 : x;
    const py = dragging ? drag!.y - 0.5 : y;
    return (
      <g key={sq + p.type + p.color} transform={`translate(${px} ${py}) scale(${1 / 45})`} opacity={dragging ? 0.9 : 1} pointerEvents="none">
        <PieceShape type={p.type} color={p.color} />
      </g>
    );
  });

  const dots = [...targets.entries()].map(([sq, mv]) => {
    const { x, y } = sqToXY(sq, orientation);
    return mv[0].captured || mv[0].flags.includes("e") ? (
      <circle key={sq} cx={x + 0.5} cy={y + 0.5} r={0.44} fill="none" stroke="rgba(20,30,40,0.45)" strokeWidth={0.09} pointerEvents="none" />
    ) : (
      <circle key={sq} cx={x + 0.5} cy={y + 0.5} r={0.16} fill="rgba(20,30,40,0.35)" pointerEvents="none" />
    );
  });

  const arrowEls = arrows.map((a, i) => {
    const s = sqToXY(a.from, orientation);
    const t = sqToXY(a.to, orientation);
    const x1 = s.x + 0.5;
    const y1 = s.y + 0.5;
    const x2 = t.x + 0.5;
    const y2 = t.y + 0.5;
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const head = 0.32;
    const ex = x2 - ux * head;
    const ey = y2 - uy * head;
    const col = a.color ?? "rgba(240,169,31,0.9)";
    return (
      <g key={i} pointerEvents="none">
        <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={col} strokeWidth={0.14} strokeLinecap="round" />
        <polygon points={`${x2},${y2} ${ex - uy * 0.2},${ey + ux * 0.2} ${ex + uy * 0.2},${ey - ux * 0.2}`} fill={col} />
      </g>
    );
  });

  return (
    <div className="relative w-full" style={{ aspectRatio: "1 / 1" }}>
      <svg
        ref={svgRef}
        viewBox="0 0 8 8"
        className="board-svg block h-full w-full rounded-lg shadow-md"
        role="group"
        aria-label={label ?? "Tablero de ajedrez. Usa las flechas para moverte y Enter para seleccionar."}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {cells}
        {dots}
        {arrowEls}
        {pieces}
      </svg>
      {promo && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/55" role="dialog" aria-label="Elige la pieza de promoción">
          <div className="pop flex gap-2 rounded-xl bg-card p-3 shadow-xl">
            {(["q", "r", "b", "n"] as const).map((p) => (
              <button
                key={p}
                onClick={() => finishPromo(p)}
                aria-label={`Promocionar a ${PIECE_NAME[p]}`}
                className="h-16 w-16 rounded-lg border border-line bg-bg active:scale-95"
              >
                <svg viewBox="0 0 45 45" className="h-full w-full">
                  <PieceShape type={p} color={game.turn()} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
