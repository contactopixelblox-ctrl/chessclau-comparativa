# Roadmap y estado

## Estado por funcionalidad
| Funcionalidad | Estado |
|---|---|
| Tablero táctil/teclado, reglas completas, promoción | Terminada y probada (unit + E2E) |
| Jugar vs Stockfish, 7 bots, perfiles de rendimiento | Terminada y probada (E2E en Chromium móvil emulado) |
| Revisión de partida, clasificación, mejor alternativa, gráfica | Terminada y probada (unit + E2E) |
| Laboratorio PGN (importar, exportar, variantes, comentarios) | Terminada y probada |
| Puzzles por tema/dificultad | Implementada y probada, **contenido pequeño: 17 puzzles** |
| Guardado IndexedDB + exportar/importar JSON | Probada en unitarias (memoria) y E2E; restauración desde archivo real no probada en E2E |
| PWA offline (shell + Stockfish) | Probada en Chromium con servicio en subdirectorio; instalación real en Android **no probada** |
| Modo claro/oscuro, sonido, vibración, accesibilidad | Implementada; auditoría con lector de pantalla **no realizada** |
| Cursos, lecciones, examen de nivel, evaluación por módulo | **Parcial:** 3 cursos (1 por nivel), 16 lecciones/evaluaciones, no los 9 cursos de 6–10 lecciones pedidos |
| Motor de lecciones (explicación, errores comunes, consecuencia de alternativas, flechas) | Implementada y probada |
| SRS (puzzles, aperturas, conceptos) | Terminada y probada (unit) |
| Aperturas: árbol, trampas, errores, práctica, jugar desde aquí | Implementada: 6 aperturas, 12 líneas |
| Finales con práctica contra el motor | Implementada: 5 posiciones |
| XP, nivel, racha, meta, logros, calendario, mascota | Terminada y probada (unit); calendario/logros vistos en E2E |
| Estadísticas y recomendaciones | Implementada sin pruebas específicas |
| Importar de Lichess (API pública) | Implementada **sin probar** (sin red desde el entorno de pruebas) |
| Chess.com, ligas, modo profesor, Capacitor, simuladores de finales | **Pendiente** |
| Dataset de puzzles/aperturas de Lichess y script de regeneración | **Pendiente** (contenido propio, validado con script) |
| Catálogo i18n | **Pendiente** |
| Descarga offline por curso | **Pendiente** (el contenido va incluido en el bundle; el motor se cachea al primer uso) |
| Lighthouse móvil | **No medido** |

## Próximos pasos
1. Ampliar contenido hasta 9 cursos y cientos de puzzles (importar subconjunto de la base abierta de Lichess tras verificar su licencia CC0 y documentar el script).
2. Extraer textos a un catálogo i18n; sustituir emojis por iconos SVG (en entornos sin fuente emoji salen recuadros).
3. Pruebas en Android real y auditoría de accesibilidad con TalkBack.
4. Medir Lighthouse; valorar separar el motor y contenido en chunks.
5. Ligas locales, modo profesor, Capacitor.

## Innovaciones pedagógicas
No se implementaron las 3 propuestas formales. Sí existe una práctica distinta: cada paso interactivo de una lección que falles vuelve a tu repaso en 10 minutos (el que aciertas, al día siguiente), de modo que los errores se repasan antes que lo ya dominado.
