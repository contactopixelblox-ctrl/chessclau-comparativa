# Licencias

## Licencia del proyecto
**GPL-3.0-or-later** (texto en `LICENSE`). Chess Clau distribuye el motor **Stockfish** (GPLv3) junto a la aplicación; por tanto la obra combinada se publica bajo GPLv3 y su código fuente debe permanecer disponible (este repositorio lo es). Quien redistribuya la app debe conservar esta licencia y los avisos de copyright.

## Componentes de terceros
| Componente | Licencia | Notas |
|---|---|---|
| Stockfish 19 (`stockfish` en npm, build lite-single de nmrugg/stockfish.js) | GPL-3.0 | Archivos en `public/engine/`. Código fuente: <https://github.com/nmrugg/stockfish.js> y <https://github.com/official-stockfish/Stockfish>. Cabecera del archivo: «License: GPLv3». |
| chess.js | BSD-2-Clause | Reglas. |
| React, React DOM, clsx, tailwind-merge | MIT | |
| Herramientas de desarrollo | MIT / Apache-2.0 | Ver `docs/DEPENDENCIES.md` (generado con `npm run licenses`). |

## Contenido propio
- **Piezas, tablero, logo y mascota «Clau»:** dibujados para este proyecto (SVG en `src/components/Pieces.tsx`, `src/components/ui.tsx`, `public/icon.svg`). Licencia del proyecto (GPL-3.0-or-later).
- **Sonidos:** generados por código con WebAudio; no hay archivos de audio.
- **Lecciones, puzzles, aperturas, finales y textos:** escritos para este proyecto. Las posiciones son posiciones ajedrecísticas de uso común (no hay copia de contenido de Chess.com, Lichess ni Duolingo). Las líneas de apertura son secuencias de jugadas estándar; las explicaciones son originales.
- **No se incluye ningún dataset externo.** La integración con Lichess es una consulta opcional a su API pública en tiempo de ejecución.

## Pendiente de verificar
Si en el futuro se incorporan datasets de Lichess (puzzles, aperturas), confirmar el texto de licencia vigente (publicados como CC0) antes de incluirlos y documentarlo aquí.
