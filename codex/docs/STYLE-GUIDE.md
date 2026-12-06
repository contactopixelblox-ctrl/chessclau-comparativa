# Guía visual

## Identidad

Chess Clau usa una marca tipográfica serif sobria con un caballo geométrico dibujado para este proyecto. La mascota original, Tiza, retoma el mismo caballo como compañera de estudio. No se usan logotipos, ilustraciones ni piezas de otras plataformas.

## Paleta

| Token | Color | Uso |
| --- | --- | --- |
| Bosque | `#183d32` | Marca, navegación y acciones principales |
| Verde pizarra | `#55786b` | Casilla oscura del tablero |
| Marfil | `#e8dfcc` | Casilla clara del tablero |
| Coral | `#e67b50` | Acento, foco y momentos de decisión |
| Papel | `#f5f3ed` | Fondo claro |
| Tinta | `#21342b` | Texto principal |

El tema oscuro conserva el tablero legible y reduce el brillo de las superficies. Los estados no dependen solo del color: incluyen texto, icono o posición.

## Tipografía y ritmo

- Titulares y nombres de curso: Georgia/system serif, sin descargar fuentes externas.
- Interfaz y controles: fuentes de sistema, con tamaño mínimo táctil de 42-46 px.
- Espacio amplio, divisores finos y alineación editorial. Las tarjetas se limitan a controles interactivos que requieren contexto.
- El tablero ocupa el ancho disponible, mantiene proporción 1:1 y permite orientación desde el control de partida.

## Movimiento y accesibilidad

- Entrada de pantalla: fundido y desplazamiento corto; mascota con flotación lenta; indicador del motor con pulso. Se respeta `prefers-reduced-motion`.
- Foco visible coral, botones con nombre accesible y navegación principal etiquetada.
- El tablero usa 64 botones con nombre de casilla/pieza, legal targets visibles y promoción elegible por controles separados.
- Contraste, modo claro/oscuro, tamaño de texto y controles de sonido/vibración viven en Perfil.

## Adaptación

- Escritorio: navegación lateral y paneles de análisis junto al tablero.
- Móvil: navegación inferior de cinco áreas, tablero fluido y controles apilados.
- No hay imágenes externas ni dependencias de red para tipografía, iconografía o contenido.