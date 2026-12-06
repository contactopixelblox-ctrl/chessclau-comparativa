import { test, expect, type Page } from "@playwright/test";

const click = (p: Page, sq: string) => p.locator(`[aria-label^="${sq},"]`).click();
const move = async (p: Page, a: string, b: string) => {
  await click(p, a);
  await click(p, b);
};

test("arranca bajo un subdirectorio y muestra la navegación", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(page).toHaveTitle(/Chess Clau/);
  await expect(page.getByRole("heading", { name: "Aprender" })).toBeVisible();
  for (const t of ["Aprender", "Practicar", "Jugar", "Analizar", "Perfil"]) await expect(page.getByRole("navigation").getByText(t)).toBeVisible();
  const manifest = await page.request.get("manifest.webmanifest");
  expect(manifest.ok()).toBeTruthy();
  expect((await page.request.get("icons/icon-192.png")).ok()).toBeTruthy();
  expect((await page.request.get("engine/stockfish-19-lite-single.wasm")).ok()).toBeTruthy();
  expect(errors).toEqual([]);
});

test("completa una lección interactiva", async ({ page }) => {
  await page.goto("./#/learn");
  await page.getByText("Primeros pasos").click();
  await page.getByText("Jaque y jaque mate").click();
  await page.getByRole("button", { name: "Continuar" }).click(); // texto
  await move(page, "a1", "a8");
  await expect(page.getByText("¡Muy bien!")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await move(page, "g1", "g7");
  await expect(page.getByText("¡Muy bien!")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("radio").nth(2).click();
  await expect(page.getByText("¡Correcto!")).toBeVisible();
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByRole("heading", { name: "¡Lección completada!" })).toBeVisible();
  await page.goto("./#/profile");
  await expect(page.getByText("Primer paso").first()).toBeVisible();
});

test("resuelve un puzzle y gana XP", async ({ page }) => {
  await page.goto("./#/practice");
  await page.locator("li button").filter({ has: page.getByText("Mate del pasillo", { exact: true }) }).click();
  await move(page, "a1", "a2"); // incorrecta
  await expect(page.getByText("Esa no es la jugada")).toBeVisible();
  await move(page, "a1", "a8");
  await expect(page.getByText("¡Correcto!")).toBeVisible();
  await page.goto("./#/profile");
  await expect(page.getByText(/XP en total/)).toContainText(/\d+ XP en total/);
  await expect(page.getByText("Ojo táctico").first()).toBeVisible();
});

test("juega contra un bot y revisa la partida", async ({ page }) => {
  await page.goto("./#/play");
  await page.getByRole("radio", { name: /Pip/ }).click();
  await page.getByRole("button", { name: /Empezar partida/ }).click();
  await move(page, "e2", "e4");
  await expect(page.getByText("Tu turno")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByLabel("Jugadas")).toContainText(/e4/);
  await expect(page.getByLabel("Jugadas").locator("b")).toHaveCount(2, { timeout: 60_000 });
  await page.getByRole("button", { name: /Rendirse/ }).click();
  await page.getByRole("button", { name: /Revisar partida/ }).click();
  await expect(page.getByRole("heading", { name: "Analizar" })).toBeVisible();
  await page.getByRole("button", { name: /Revisar con el motor/ }).click();
  await expect(page.getByText("Precisión · Blancas")).toBeVisible({ timeout: 100_000 });
});

test("laboratorio PGN: importar, variantes y exportar", async ({ page }) => {
  await page.goto("./#/analyze");
  await page.getByLabel("PGN", { exact: true }).fill('[White "Ana"]\n[Black "Beto"]\n\n1. e4 e5 (1... c5) 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0');
  await page.getByRole("button", { name: "Cargar PGN" }).click();
  const moves = page.getByRole("region", { name: "Jugadas" });
  await expect(moves).toContainText("Qxf7#");
  await expect(moves).toContainText("c5");
  await page.getByRole("button", { name: "Jugada siguiente" }).click();
  await page.getByLabel("Comentario de la jugada seleccionada").fill("Apertura central");
  await expect(moves).toContainText("💬");
  await page.getByRole("button", { name: "Copiar PGN" }).click();
  await expect(page.getByText(/PGN copiado|No se pudo copiar/)).toBeVisible();
  await page.getByLabel("PGN", { exact: true }).fill("1. e4 e5 2. Ke4");
  await page.getByRole("button", { name: "Cargar PGN" }).click();
  await expect(page.getByRole("alert")).toContainText(/ilegal/);
});

test("funciona sin conexión tras la primera carga (incluido Stockfish)", async ({ page, context }) => {
  const startGame = async () => {
    await page.goto("./#/play");
    await page.getByRole("radio", { name: /Pip/ }).click();
    await page.getByRole("button", { name: /Empezar partida/ }).click();
    await expect(page.getByText(/motor Stockfish/)).toBeVisible({ timeout: 30_000 });
  };
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await startGame(); // primera vez: descarga y cachea el motor
  await page.reload();
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("navigation")).toBeVisible();
  await startGame(); // sin red: el motor sale de la caché del service worker
  await context.setOffline(false);
});
