// Sirve ./dist bajo un prefijo (por defecto /chess-clau/) para simular GitHub Pages de proyecto.
// Sin cabeceras COOP/COEP, igual que Pages. Uso: node scripts/serve-subdir.mjs [puerto] [prefijo]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const port = Number(process.argv[2] ?? 4173);
const prefix = (process.argv[3] ?? "/chess-clau/").replace(/\/?$/, "/");
const root = new URL("../dist/", import.meta.url).pathname;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".css": "text/css" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === prefix.slice(0, -1)) {
    res.writeHead(301, { Location: prefix }).end();
    return;
  }
  if (!url.pathname.startsWith(prefix)) {
    res.writeHead(404).end("404: fuera del subdirectorio " + prefix);
    return;
  }
  let rel = normalize(decodeURIComponent(url.pathname.slice(prefix.length))).replace(/^(\.\.[/\\])+/, "");
  if (!rel || rel === "." || rel.endsWith("/")) rel = join(rel === "." ? "" : rel, "index.html");
  try {
    const file = join(root, rel);
    if (!(await stat(file)).isFile()) throw new Error("no es archivo");
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("404");
  }
}).listen(port, () => console.log(`Sirviendo dist en http://localhost:${port}${prefix}`));
