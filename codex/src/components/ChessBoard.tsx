import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";

interface ChessBoardProps {
  fen: string;
  orientation?: "white" | "black";
  interactive?: boolean;
  lastMove?: { from: string; to: string } | null;
  label?: string;
  onMove?: (from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") => void;
}

const files = "abcdefgh";
const pieceNames: Record<string, string> = { p: "peón", n: "caballo", b: "alfil", r: "torre", q: "dama", k: "rey" };

function PieceShape({ type, color }: { type: string; color: "w" | "b" }) {
  const light = color === "w";
  return (
    <svg className={`piece-shape${light ? " piece-shape--white" : " piece-shape--black"}`} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 54h38v5H13zM18 49h28l3 5H15z" />
      {type === "p" && <><circle cx="32" cy="19" r="8" /><path d="M23 30c1-3 4-5 9-5s8 2 9 5l4 18H19z" /></>}
      {type === "r" && <><path d="M19 11h8v7h10v-7h8v14H19z" /><path d="M23 25h18l3 23H20z" /></>}
      {type === "b" && <><circle cx="32" cy="16" r="7" /><path d="M27 24c-6 7-7 13-8 24h26c-1-11-2-17-8-24z" /><path d="m27 31 10 10" className="piece-cut" /></>}
      {type === "q" && <><path d="m18 27-6-12 13 7 7-13 7 13 13-7-6 12z" /><circle cx="12" cy="13" r="3" /><circle cx="32" cy="7" r="3" /><circle cx="52" cy="13" r="3" /><path d="M21 29h22l4 19H17z" /></>}
      {type === "k" && <><path d="M29 7h6v8h7v6h-7v6h-6v-6h-7v-6h7z" /><path d="M25 27c-5 5-7 11-8 21h30c-1-10-3-16-8-21z" /></>}
      {type === "n" && <><path d="M17 48c2-7 1-12-2-18 6-2 10-7 12-15l-6-6c9-1 17 2 21 9l7 13c2 5 1 11-1 17z" /><path d="M23 25c6-2 12-1 18 2" className="piece-cut" /><circle cx="35" cy="19" r="1.6" className="piece-eye" /></>}
    </svg>
  );
}

export function ChessBoard({
  fen,
  orientation = "white",
  interactive = false,
  lastMove = null,
  label = "Tablero de ajedrez",
  onMove,
}: ChessBoardProps) {
  const game = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const legalTargets = useMemo(
    () => (selected ? game.moves({ square: selected, verbose: true }).map((move) => move.to) : []),
    [game, selected],
  );

  const orderedFiles = orientation === "white" ? [...files] : [...files].reverse();
  const orderedRanks = orientation === "white" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];

  function tryMove(from: Square, to: Square) {
    const piece = game.get(from);
    const candidate = game.moves({ square: from, verbose: true }).find((move) => move.to === to);
    if (!candidate || !piece) return false;
    if (piece.type === "p" && (to.endsWith("8") || to.endsWith("1"))) {
      setPromotion({ from, to });
      return true;
    }
    onMove?.(from, to);
    setSelected(null);
    return true;
  }

  function chooseSquare(square: Square) {
    if (!interactive || !onMove || promotion) return;
    if (selected && legalTargets.includes(square)) {
      tryMove(selected, square);
      return;
    }
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setSelected(square);
      return;
    }
    setSelected(null);
  }

  return (
    <div className="board-wrap">
      <div className="chess-board" role="grid" aria-label={label}>
        {orderedRanks.flatMap((rank, row) =>
          orderedFiles.map((file, column) => {
            const square = `${file}${rank}` as Square;
            const piece = game.get(square);
            const isLight = (files.indexOf(file) + rank) % 2 === 0;
            const isSelected = square === selected;
            const isLast = lastMove?.from === square || lastMove?.to === square;
            const isLegal = legalTargets.includes(square);
            const rankLabel = column === 0 ? `, fila ${rank}` : "";
            const fileLabel = row === 7 ? `, columna ${file}` : "";
            return (
              <button
                key={square}
                type="button"
                role="gridcell"
                className={`board-square ${isLight ? "board-square--light" : "board-square--dark"}${isSelected ? " is-selected" : ""}${isLast ? " was-last" : ""}${isLegal ? " can-move" : ""}`}
                aria-label={`Casilla ${square}${piece ? `, ${piece.color === "w" ? "blancas" : "negras"}, ${pieceNames[piece.type]}` : " vacía"}${rankLabel}${fileLabel}`}
                aria-selected={isSelected}
                onClick={() => chooseSquare(square)}
                onDragOver={(event) => interactive && event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = event.dataTransfer.getData("text/plain") as Square;
                  if (from) tryMove(from, square);
                }}
              >
                {column === 0 && <span className="board-coordinate board-coordinate--rank">{rank}</span>}
                {row === 7 && <span className="board-coordinate board-coordinate--file">{file}</span>}
                {piece && (
                  <span
                    className="piece-holder"
                    draggable={interactive}
                    onDragStart={(event) => {
                      if (!interactive) return;
                      event.dataTransfer.setData("text/plain", square);
                      setSelected(square);
                    }}
                  >
                    <PieceShape type={piece.type} color={piece.color} />
                  </span>
                )}
                {isLegal && <span className={`legal-dot${piece ? " legal-dot--capture" : ""}`} aria-hidden="true" />}
              </button>
            );
          }),
        )}
      </div>
      {promotion && (
        <div className="promotion-prompt" role="group" aria-label="Elige pieza para promocionar">
          <span>Promocionar a</span>
          {(["q", "r", "b", "n"] as const).map((piece) => (
            <button
              key={piece}
              type="button"
              className="promotion-choice"
              aria-label={pieceNames[piece]}
              onClick={() => {
                onMove?.(promotion.from, promotion.to, piece);
                setPromotion(null);
                setSelected(null);
              }}
            >
              <PieceShape type={piece} color={game.turn()} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}