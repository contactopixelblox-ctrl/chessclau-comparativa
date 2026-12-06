# Arquitectura

**Stack y justificación**
| Pieza | Por qué |
|---|---|
| React 19 + Vite + Tailwind 4 | Base del entorno; UI declarativa, build rápido, CSS pequeño. |
| TypeScript estricto | Mantenibilidad del dominio (PGN, SRS, motor). |
| chess.js (BSD-2) | Reglas completas probadas; no reescribimos reglas. |
| Stockfish 19 lite-single (GPLv3) | Un hilo y 1,8 MB de WASM: no necesita `SharedArrayBuffer` ni cabeceras COOP/COEP (GitHub Pages no las permite). |
| IndexedDB directo (sin librería) | ~40 líneas bastan; evita una dependencia. |
| clsx + tailwind-merge | Composición de clases (ya en la plantilla). |
| Vitest / Playwright (dev) | Unitarias y E2E móvil. |
| sharp (dev) | Solo para generar los PNG de iconos desde el SVG. |

**Capas** (`src/`)
- `lib/chessUtil.ts` UCI/SAN, clasificación de jugadas, fases.
- `lib/engine.ts` gestor de motor: Stockfish por UCI en Web Worker; si falla (sin WASM, timeout 12 s, error) cae a `engineCore.ts` (alfa-beta propio, worker embebido con `?worker&inline`). Cola de análisis, `stop()` al salir de pantalla, perfiles ahorro/equilibrado/máximo (hash, tiempo, profundidad).
- `lib/pgn.ts` árbol con variantes, comentarios y NAG; parser y exportador propios.
- `lib/review.ts` análisis posición a posición, pérdida de probabilidad de ganar → mejor/buena/imprecisión/error/blunder.
- `lib/srs.ts`, `gamification.ts`, `actions.ts` repetición espaciada, XP/racha/logros. Las recompensas solo se otorgan por aprender (aciertos, repasos, lecciones, partidas); abrir la app no da XP; un puzzle solo da XP completo la primera vez.
- `lib/store.ts` estado global + persistencia IndexedDB con escritura diferida; `backup.ts` exporta/importa JSON versionado.
- `content/*.json` datos pedagógicos separados del código; `lib/content.ts` los tipa.
- `components/Board.tsx` tablero SVG: toque, arrastre, teclado (flechas + Enter), promoción, flechas/marcas, etiquetas ARIA por casilla.
- `components/Runners.tsx` ejecutores reutilizables (puzzle, paso de lección, línea de apertura) usados por Aprender, Practicar y Repaso.
- `pages/*` cinco pestañas; navegación por hash (`#/learn`…), válida en cualquier subdirectorio.

**PWA:** `public/manifest.webmanifest`, `public/sw.js` (red primero para la app, caché primero para el motor, sin `skipWaiting` automático; el aviso de actualización lo gestiona `lib/pwa.ts`). El workflow sustituye `__BUILD_ID__` por el hash del commit.

**Build:** `vite-plugin-singlefile` (de la plantilla) deja JS+CSS inline en un único `dist/index.html` (~440 KB, ~142 KB gzip). Los archivos de `public/` (motor, iconos, manifest, sw) se copian aparte y se cargan con URLs relativas, así que no hace falta configurar `base`. Consecuencia: la carga diferida por módulo no aporta, porque todo va en un archivo.

**Internacionalización:** textos en español dentro de componentes y JSON. No hay catálogo i18n extraído todavía (ver ROADMAP).
