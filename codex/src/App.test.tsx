// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "./App";

describe("flujo esencial de la academia", () => {
  beforeEach(async () => {
    await new Promise<void>((resolve) => {
      const request = indexedDB.deleteDatabase("chess-clau-local");
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    });
  });

  afterEach(cleanup);

  it("permite resolver un puzzle y registra progreso real", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Chess Clau" });
    fireEvent.click(screen.getAllByRole("button", { name: "Practicar" })[0]);
    await screen.findByRole("heading", { name: "La debilidad de f7" });

    fireEvent.click(screen.getByRole("gridcell", { name: /Casilla h5/ }));
    fireEvent.click(screen.getByRole("gridcell", { name: /Casilla f7/ }));

    await screen.findByText("Exacto. Esa es la idea.");
    await waitFor(() => expect(screen.getByText("Reto resuelto. +10 XP y repaso programado.")).toBeTruthy());
  });
});