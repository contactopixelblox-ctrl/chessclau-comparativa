/* Chess Clau service worker.
 * BUILD_ID se reemplaza en el despliegue (workflow) para que cada versión sea un SW distinto. */
const BUILD_ID = "__BUILD_ID__";
const SHELL = "clau-shell-" + BUILD_ID;
const ENGINE = "clau-engine-v1"; // el motor no cambia entre versiones de la app
const KEEP = [SHELL, ENGINE];

self.addEventListener("install", (event) => {
  const base = self.registration.scope;
  event.waitUntil(
    caches.open(SHELL).then((c) =>
      c.addAll([base, base + "manifest.webmanifest", base + "icons/icon-192.png", base + "icons/icon-512.png"]).catch(() => {})
    )
  );
  // No hacemos skipWaiting automático: la app avisa "hay una versión nueva" y el usuario decide.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // APIs externas (Lichess) van directo a la red

  // Motor (JS + WASM): cache-first, se guarda la primera vez que se usa (o al precargar).
  if (url.pathname.includes("/engine/")) {
    event.respondWith(
      caches.open(ENGINE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Navegación y resto: red primero (para recibir versiones nuevas), caché como respaldo offline.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === "navigate") {
          const shell = await caches.match(self.registration.scope);
          if (shell) return shell;
        }
        return Response.error();
      })
  );
});
