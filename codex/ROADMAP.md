# Roadmap

## Estado de esta entrega

| Prioridad | Estado | Evidencia |
| --- | --- | --- |
| P0 tablero y reglas | Implementado y probado en Vitest | Enroque, al paso, promoción, mate, tablas y selección legal del tablero |
| P0 motor local | Implementado; protocolo UCI comprobado en Node | Stockfish.js 19 lite single-threaded y WASM locales; falta prueba Worker en Android real |
| P0 bots y perfiles | Implementado | Seis perfiles Skill Level/Elo aproximado, perfiles de consumo, límite de hilo y fallback explícito |
| P0 revisión | Implementada; motor real en navegador pendiente de prueba manual | Evaluación, clasificación, mejor alternativa, gráfico y revisión con worker |
| P0 PGN | Implementado parcialmente | Importar/exportar, navegar, comentarios y RAV creadas; variantes importadas complejas pendientes |
| P0 puzzles | Implementado y validado | Ocho retos propios; FEN y solución se validan con `chess.js` |
| P0 progreso y backup | Implementado y probado con IndexedDB simulado | Progreso, partidas, JSON de respaldo/restauración |
| P0 PWA/offline | Implementado; instalación real pendiente | Manifest, iconos, SW y prueba estática bajo `/repo/`; Chrome Android no disponible aquí |
| P1 cursos y evaluación | Implementado | 9 cursos, 54 lecciones y evaluación de 6 preguntas por módulo |
| P1 SRS | Implementado para lecciones, puzzles y aperturas | Intervalos probados con Vitest |
| P1 aperturas | Implementado parcialmente | Seis líneas, ideas, errores, preguntas y práctica desde posición; árbol profundo pendiente |
| P1 finales | Parcial | Fundamentos en cursos y puzzle de promoción; colección teórica contra motor pendiente |
| P1 gamificación y estadísticas | Implementado | XP, nivel, racha, meta, calendario, logros, temas y recomendación |
| P2 importaciones externas, ligas y modo profesor | Pendiente | No se simulan servicios remotos ni funciones no existentes |

## Innovaciones pedagógicas evaluadas

| Idea | Utilidad | Viabilidad | Coste/rendimiento | Estado |
| --- | --- | --- | --- | --- |
| Huella de errores por tema | Recomienda práctica a partir de fallos reales, no del tiempo abierto | Alta: agregación local de intentos | Bajo; no exige más CPU ni red | Base implementada con estadísticas por tema; los patrones finos quedan para después |
| Explica antes de consultar el motor | El jugador anota su plan y luego compara con la alternativa del motor | Alta: comentario local por posición | Bajo en recursos, moderado en UI | Parcial: comentarios y revisión existen, pero no se exige justificar antes |
| Repaso que cambia de forma | Recupera un concepto como pregunta, puzzle o apertura según el historial | Media-alta: combina SRS y contenido existente | Bajo; el contenido necesita curación | Parcial: lecciones, puzzles y aperturas ya tienen tarjetas, falta alternar modalidades automáticamente |

## Próximos pasos

1. Verificar Worker, instalación y modo avión en Chrome Android físico de gama media y baja.
2. Añadir una biblioteca de finales teóricos verificada con soluciones y pruebas automáticas.
3. Preservar y validar RAV/comments de PGN importados, no solo variantes creadas en el laboratorio.
4. Medir Lighthouse móvil en un despliegue real; documentar números antes de fijar un objetivo de rendimiento.
5. Añadir más rutas de aperturas y métricas por modalidad sin aumentar el bundle inicial.