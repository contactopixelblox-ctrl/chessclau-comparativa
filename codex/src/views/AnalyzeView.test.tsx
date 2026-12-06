// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { initialProgress } from "../domain/progress";
import { AnalyzeView } from "./AnalyzeView";

describe("laboratorio PGN", () => {
  afterEach(cleanup);

  it("navega una partida, crea una variante y carga otro PGN", () => {
    render(<AnalyzeView progress={initialProgress} savedGames={[]} notify={vi.fn()} onOpenPgn={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Jugada siguiente" }));
    expect(screen.getByText("POSICIÓN 1 / 10")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Nueva variante/ }));
    fireEvent.click(screen.getByRole("gridcell", { name: /Casilla e7/ }));
    fireEvent.click(screen.getByRole("gridcell", { name: /Casilla e5/ }));
    fireEvent.click(screen.getByRole("button", { name: "Terminar variante" }));
    expect(screen.getByText("RAV guardada: 1... e5")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("PEGA UN PGN O UNA SECUENCIA DE JUGADAS"), { target: { value: "1. d4 d5 2. c4" } });
    fireEvent.click(screen.getByRole("button", { name: /Cargar partida/ }));
    expect(screen.getByText("3 medias jugadas cargadas")).toBeTruthy();
  });
});