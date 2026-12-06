// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Chess } from "chess.js";
import { ChessBoard } from "./ChessBoard";

describe("tablero accesible y táctil", () => {
  afterEach(cleanup);

  it("filtra destinos ilegales y emite una jugada legal", () => {
    const onMove = vi.fn();
    const view = render(<ChessBoard fen={new Chess().fen()} interactive onMove={onMove} />);

    fireEvent.click(view.getByRole("gridcell", { name: /Casilla e2/ }));
    expect(view.getByRole("gridcell", { name: /Casilla e4/ }).className).toContain("can-move");
    fireEvent.click(view.getByRole("gridcell", { name: /Casilla e4/ }));

    expect(onMove).toHaveBeenCalledWith("e2", "e4");
    expect(onMove).not.toHaveBeenCalledWith("e2", "e5");
  });

  it("solicita la pieza al coronar un peon", () => {
    const onMove = vi.fn();
    const view = render(<ChessBoard fen="7k/P7/8/8/8/8/8/7K w - - 0 1" interactive onMove={onMove} />);

    fireEvent.click(view.getByRole("gridcell", { name: /Casilla a7/ }));
    fireEvent.click(view.getByRole("gridcell", { name: /Casilla a8/ }));
    fireEvent.click(view.getByRole("button", { name: "dama" }));

    expect(onMove).toHaveBeenCalledWith("a7", "a8", "q");
  });
});