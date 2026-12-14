# ChessClau Analysis

Analizador de partidas PGN para GitHub Pages, con interfaz azul oscuro, tablero interactivo, lista de movimientos, flechas de mejor jugada y análisis mediante Stockfish en el navegador.

## Publicación
Esta versión está en la carpeta `chessclau-analysis/` del repositorio ChessClau comparativa.

1. En GitHub abre **Settings → Pages** y comprueba que la fuente de publicación sea la rama y carpeta que publica el sitio.
2. Si Pages publica desde la raíz `/(root)`, visita `https://contactopixelblox-ctrl.github.io/chessclau-comparativa/chessclau-analysis/`.
3. Si Pages publica desde `/docs` o desde una carpeta de compilación, copia esta carpeta a esa raíz publicada o configura una acción de despliegue adecuada.
4. Abre la web, pega un PGN o carga un archivo `.pgn`, pulsa **Cargar PGN** y luego **Analizar partida**.

## Dependencias y licencias
- `chess.js` 0.13.4, licencia BSD-2-Clause: https://github.com/jhlywa/chess.js
- Stockfish.js 10.0.2 (compilación WebAssembly), licencia GPL-3.0: https://github.com/niklasf/stockfish.js
- Esta versión usa CDN para descargar dependencias y requiere conexión a Internet al abrir por primera vez.
- Si distribuyes una copia de Stockfish, sus binarios o modificaciones, cumple la GPL-3.0, incluye los avisos y ofrece el código fuente correspondiente. Consulta la licencia oficial y los archivos de la versión exacta antes de redistribuir.
- ChessClau Analysis es un proyecto independiente y no está afiliado a Chess.com.

## Límites de esta beta
La precisión y las etiquetas son heurísticas propias y no replican el algoritmo privado de Chess.com. La etiqueta «de libro» requiere una base de datos de aperturas y no se atribuye automáticamente en esta versión. El motor corre en el navegador y el tiempo de análisis depende del dispositivo y de la profundidad elegida.
