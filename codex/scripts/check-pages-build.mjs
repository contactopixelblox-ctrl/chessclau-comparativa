import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize, extname } from "node:path";

const dist = join(process.cwd(), "dist");
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "stockfish/stockfish-19-lite-single.js",
  "stockfish/stockfish-19-lite-single.wasm",
];

for (const file of required) await stat(join(dist, file));
const html = await readFile(join(dist, "index.html"), "utf8");
const manifest = JSON.parse(await readFile(join(dist, "manifest.webmanifest"), "utf8"));
assert.match(html, /href="\.\/manifest\.webmanifest"/);
assert.match(html, /href="\.\/icon\.svg"/);
assert.equal(manifest.start_url, "./");
assert.equal(manifest.scope, "./");
assert.doesNotMatch(html, /(?:src|href)="\/(?:assets|stockfish|manifest|icon)/);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  if (!pathname.startsWith("/repo/")) {
    response.writeHead(404).end("not found");
    return;
  }
  const relative = decodeURIComponent(pathname.slice("/repo/".length)) || "index.html";
  const safePath = normalize(relative).replace(/^\.\.(?:[\\/]|$)/, "");
  const file = join(dist, safePath || "index.html");
  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const origin = `http://127.0.0.1:${address.port}/repo/`;
try {
  const checks = ["", "manifest.webmanifest", "sw.js", "stockfish/stockfish-19-lite-single.js", "stockfish/stockfish-19-lite-single.wasm"];
  for (const path of checks) {
    const response = await fetch(new URL(path, origin));
    assert.equal(response.status, 200, `${path || "index.html"} debe responder bajo /repo/`);
    if (path.endsWith(".wasm")) assert.equal(response.headers.get("content-type"), "application/wasm");
  }
  console.log("GitHub Pages subdirectory check OK: /repo/, manifest, SW, worker y WASM.");
} finally {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}