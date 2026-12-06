# Pruebas: resultados reales

Entorno: Linux sandbox, Node 20, Chromium headless (Playwright 1.65, emulando Pixel 5). **No hay un dispositivo Android físico.**

| Comando | Resultado |
|---|---|
| `npm test` (Vitest, solo `src/`) |  Test Files 5 passed (5); Tests 37 passed (37); |
| `npm run validate:content -- --engine` | Todas las posiciones legales; mates verificados; la primera jugada de los 17 puzzles coincide con Stockfish (o es equivalente: p. ej. Rb7/Ra7 en el mate en 2). Avisos didácticos (el motor prefiere otra jugada válida en 2 ejercicios de apertura y en el mate en 2). Contenido válido: 17 puzzles, 3 cursos, 16 lecciones, 12 líneas de apertura, 5 finales. |
| `npm run build` | OK; `dist/index.html` ≈ 441 KB (142 KB gzip) + `public/` |
| `npm run test:e2e` (6 pruebas, servidor en `/chess-clau/`) | 6 passed |

## Qué cubren las pruebas
- **Unitarias (37):** enroque, al paso, promoción, mate, ahogado, material insuficiente, triple repetición; PGN con variantes/comentarios/NAG, ida y vuelta, FEN inicial, errores; SRS; XP, nivel, racha, logros; copia de seguridad y recuperación; motor de respaldo (mate en 1, capturas, punto de vista de blancas, límite de tiempo); clasificación de jugadas.
- **E2E (Pixel 5 emulado, subdirectorio):** arranque y navegación, manifest/iconos/WASM accesibles bajo el prefijo; completar lección; resolver puzzle (con fallo previo) y verlo en logros; jugar contra Pip y revisar la partida con el motor; laboratorio PGN (variantes, comentario, error de PGN ilegal); **recarga sin conexión con Stockfish servido desde la caché del service worker**.
- Errores reales encontrados y corregidos gracias a estas pruebas: recarga espuria en la primera instalación del SW; posición «pieza colgada» que acababa en tablas; FEN ilegales; solución de Lucena.

## Lo que NO se pudo probar
- Android físico (rendimiento en gama baja, vibración, audio, instalación PWA real, TalkBack).
- **Lighthouse:** no se midió; no se afirma ninguna puntuación.
- El workflow de GitHub Actions no se ejecutó en GitHub (sin acceso); sus comandos sí se ejecutaron localmente.
- Importación desde Lichess (sin red desde el entorno de pruebas): código implementado, error de red gestionado, sin prueba.
- Restaurar copia de seguridad desde un archivo real vía interfaz (se probó la lógica, no el selector de archivos).
- En el sandbox los emojis de la navegación se ven como recuadros por falta de fuente; en Android Chrome existen, pero no se verificó.
- Precisión de Elo de los bots: es aproximada y no calibrada.

## Prueba manual en Android (guía)
1. Abre la URL en Chrome → instala → abre en modo avión: debe cargar Aprender.
2. Jugar → Pip → mueve con el dedo (toque y arrastre); comprueba que Stockfish aparece como motor activo.
3. Perfil → Ahorro/Máximo: comprueba tiempos de respuesta del bot.
4. Activa TalkBack y recorre el tablero con deslizamientos.
5. Perfil → Exportar, Borrar, Importar: el progreso debe volver.
