# Arquitectura

## Principios

- React 19, TypeScript y Vite forman una aplicación cliente estática. Tailwind CSS v4 ya estaba configurado; el lenguaje visual se implementa con tokens y CSS propio para controlar el peso y la identidad.
- `chess.js` es la autoridad de reglas: legalidad, estados terminales, PGN y jugadas especiales. La UI no duplica esas reglas.
- Ninguna acción principal requiere cuenta ni red. La red solo se usa para entregar los archivos estáticos durante la primera visita o una actualización.
- Los módulos se separan por dominio, pantalla, motor y datos. El contenido didáctico reside fuera de los componentes.

## Mapa de carpetas

```text
src/
  App.tsx                   navegación, preferencias globales y persistencia
  components/               tablero SVG original, iconos, marca y navegación
  data/                     cursos, puzzles, aperturas y validador de contenido
  domain/                   progreso, SRS, almacenamiento, UCI y feedback
  engine/                   cliente UCI del Web Worker
  views/                    Aprender, Practicar, Jugar, Analizar y Perfil
public/
  stockfish/                Stockfish.js lite de un hilo, WASM y GPL-3.0
  manifest.webmanifest      identidad y alcance instalable
  sw.js                     app shell, motor, fallback offline y actualización
docs/                       guía visual
scripts/                    verificación de licencias y del build Pages
.github/workflows/          pruebas y despliegue a GitHub Pages
```

## Ajedrez y motor

El tablero es un grid de 64 botones accesibles, con piezas SVG diseñadas para Chess Clau. El usuario puede tocar origen y destino, ver jugadas legales y elegir promoción; el arrastre se ofrece como complemento para escritorio.

`StockfishClient` crea el worker bajo `new URL("./stockfish/...", document.baseURI)`. El build single-threaded no usa `SharedArrayBuffer`; cada búsqueda limita Threads a 1 y Hash a 16 MB. El perfil de motor ajusta profundidad; cada rival configura Skill Level y UCI_Elo. La búsqueda se detiene al cambiar de pantalla o esconder la pestaña. Si el motor falla, Jugar elige una jugada local sencilla y muestra el aviso de respaldo.

La revisión construye FEN por cada media jugada, busca evaluación y mejor jugada con el mismo worker, convierte el score al punto de vista blanco y clasifica la pérdida por umbrales. Es una guía pedagógica aproximada, no un informe certificado de torneo. En posiciones de mate, las evaluaciones están limitadas para la gráfica.

## Datos y progreso

- `courses.json`: 9 cursos, 3 por nivel y 6 lecciones evaluables por curso. Incluye explicaciones en español y una posición interactiva para practicar una horquilla.
- `puzzles.json`: 8 posiciones originales. `validateContent()` comprueba el FEN, la legalidad de la solución y el mate para los problemas etiquetados como mate en una.
- `openings.json`: seis líneas de apertura con idea, error común y pregunta de recuerdo; no es una base estadística externa.
- `storage.ts`: IndexedDB con un almacén clave-valor para progreso y partidas. Importación/exportación de backup valida formato y versión.
- `srs.ts`: repetición espaciada simplificada basada en SM-2, usada por lecciones, puzzles y preguntas de aperturas.
- `progress.ts`: XP, nivel, racha por día activo, meta diaria, actividad y métricas de puzzles. Abrir la aplicación no otorga XP.

## Navegación y PWA

La vista seleccionada vive en estado React; no se necesita router de servidor ni fallback `404.html`. La navegación inferior está priorizada en móvil. El build usa `--base=./`, `vite-plugin-singlefile` y rutas relativas desde `document.baseURI` para que `/REPOSITORIO/` resuelva el worker, el manifest, el service worker y el WASM.

El service worker precarga HTML, manifest, iconos y motor de un hilo. Las navegaciones usan red primero con fallback al app shell; los recursos estáticos son caché primero. La nueva versión espera una acción explícita del usuario y limpia cachés antiguas al activarse.

## Límites deliberados

- No hay servidor, cuentas, sincronización ni importación externa de partidas.
- La revisión puede requerir tiempo y batería en partidas largas; limita el lote a 51 posiciones por ejecución.
- La rama de variantes creada desde la vista se exporta como RAV sencilla. Variantes arbitrarias de PGN importados pueden no preservarse por el parser de `chess.js`.
- El perfil Máximo sigue usando un solo hilo por compatibilidad con GitHub Pages; no puede habilitar SharedArrayBuffer.