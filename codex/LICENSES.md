# Licencias y atribuciones

Chess Clau se distribuye bajo **GNU GPL v3** (`LICENSE`). Se elige GPL-3.0-only porque el motor Stockfish incluido es GPL-3.0. Al redistribuir la aplicación compilada, conserva el texto GPL, este inventario, `public/stockfish/COPYING.txt` y el puntero a la fuente correspondiente documentado en `public/stockfish/README.md`.

## Dependencias de ejecución

| Dependencia | Versión | Licencia | Uso |
| --- | --- | --- | --- |
| React | 19.2.6 | MIT | Interfaz y estado |
| React DOM | 19.2.6 | MIT | Renderizado web |
| chess.js | 1.4.0 | BSD-2-Clause | Reglas, PGN y validación |
| Stockfish.js | 19.0.1 | GPL-3.0 | Motor de ajedrez local en Web Worker; se distribuye como archivos estáticos |

El aviso completo BSD-2-Clause de chess.js se incluye en `licenses/chess.js-BSD-2-Clause.txt`. El texto completo GPL-3.0 de Stockfish está en `public/stockfish/COPYING.txt`; la fuente de la versión empaquetada está enlazada en el README del bundle.

## Herramientas de desarrollo

Vite, TypeScript, Tailwind CSS y sus plugins usan MIT o Apache-2.0. Vitest, jsdom, Testing Library y fake-indexeddb son herramientas de desarrollo/pruebas; no son necesarias en el navegador publicado. El inventario completo, incluidas dependencias transitivas y licencias declaradas por npm, se genera con:

```sh
npm ci
npm run licenses
```

El script falla si encuentra un paquete sin licencia declarada. La tabla siguiente es una instantánea del árbol instalado al generar esta entrega; contrástala con el script al actualizar dependencias.

## Recursos propios y datos

- Logo, mascota Tiza, piezas SVG, iconos y marca: dibujados específicamente para Chess Clau; no son copias de Chess.com, Lichess ni Duolingo.
- Iconos PNG PWA: rasterizados desde formas originales de Chess Clau; sin paquete gráfico de terceros.
- Cursos, puzzles, preguntas de aperturas y explicaciones: contenido escrito para este proyecto; no se incluye ningún dataset externo.
- Sonidos: tonos breves sintetizados con Web Audio API; no se distribuyen archivos de sonido.
- Tipografía: fuentes de sistema del dispositivo; no se descarga ni redistribuye una fuente web.

## Inventario npm
| Paquete | Licencia declarada |
| --- | --- |
| @asamuzakjp/css-color@5.1.11 | MIT |
| @asamuzakjp/dom-selector@7.1.1 | MIT |
| @asamuzakjp/generational-cache@1.0.1 | MIT |
| @asamuzakjp/nwsapi@2.3.9 | MIT |
| @babel/code-frame@7.29.17 | MIT |
| @babel/compat-data@7.29.17 | MIT |
| @babel/core@7.29.17 | MIT |
| @babel/generator@7.29.17 | MIT |
| @babel/helper-compilation-targets@7.29.17 | MIT |
| @babel/helper-globals@7.29.17 | MIT |
| @babel/helper-module-imports@7.29.17 | MIT |
| @babel/helper-module-transforms@7.29.17 | MIT |
| @babel/helper-plugin-utils@7.29.17 | MIT |
| @babel/helper-string-parser@7.29.17 | MIT |
| @babel/helper-validator-identifier@7.29.17 | MIT |
| @babel/helper-validator-option@7.29.17 | MIT |
| @babel/helpers@7.29.17 | MIT |
| @babel/parser@7.29.17 | MIT |
| @babel/plugin-transform-react-jsx-self@7.29.7 | MIT |
| @babel/plugin-transform-react-jsx-source@7.29.7 | MIT |
| @babel/runtime@7.29.17 | MIT |
| @babel/template@7.29.17 | MIT |
| @babel/traverse@7.29.17 | MIT |
| @babel/types@7.29.17 | MIT |
| @bramus/specificity@2.4.5 | MIT |
| @csstools/color-helpers@6.1.3 | MIT-0 |
| @csstools/css-calc@3.4.4 | MIT |
| @csstools/css-color-parser@4.2.8 | MIT |
| @csstools/css-parser-algorithms@4.0.3 | MIT |
| @csstools/css-syntax-patches-for-csstree@1.1.17 | MIT-0 |
| @csstools/css-tokenizer@4.0.3 | MIT |
| @esbuild/linux-x64@0.28.2 | MIT |
| @exodus/bytes@1.16.0 | MIT |
| @jridgewell/gen-mapping@0.3.13 | MIT |
| @jridgewell/remapping@2.3.5 | MIT |
| @jridgewell/resolve-uri@3.1.3 | MIT |
| @jridgewell/sourcemap-codec@1.6.0 | MIT |
| @jridgewell/trace-mapping@0.3.31 | MIT |
| @rolldown/pluginutils@1.0.0-beta.47 | MIT |
| @rollup/rollup-linux-x64-gnu@4.70.0 | MIT |
| @rollup/rollup-linux-x64-musl@4.70.0 | MIT |
| @standard-schema/spec@1.1.0 | MIT |
| @tailwindcss/node@4.1.17 | MIT |
| @tailwindcss/oxide-linux-x64-gnu@4.1.17 | MIT |
| @tailwindcss/oxide-linux-x64-musl@4.1.17 | MIT |
| @tailwindcss/oxide@4.1.17 | MIT |
| @tailwindcss/vite@4.1.17 | MIT |
| @testing-library/dom@10.4.2 | MIT |
| @testing-library/react@16.3.3 | MIT |
| @testing-library/user-event@14.6.14 | MIT |
| @types/aria-query@5.0.4 | MIT |
| @types/babel__core@7.20.5 | MIT |
| @types/babel__generator@7.27.0 | MIT |
| @types/babel__template@7.4.4 | MIT |
| @types/babel__traverse@7.28.0 | MIT |
| @types/chai@5.2.3 | MIT |
| @types/deep-eql@4.0.2 | MIT |
| @types/estree@1.0.11 | MIT |
| @types/node@22.19.17 | MIT |
| @types/react-dom@19.2.3 | MIT |
| @types/react@19.2.7 | MIT |
| @vitejs/plugin-react@5.1.1 | MIT |
| @vitest/expect@4.1.12 | MIT |
| @vitest/mocker@4.1.12 | MIT |
| @vitest/pretty-format@4.1.12 | MIT |
| @vitest/runner@4.1.12 | MIT |
| @vitest/snapshot@4.1.12 | MIT |
| @vitest/spy@4.1.12 | MIT |
| @vitest/utils@4.1.12 | MIT |
| ansi-regex@5.0.1 | MIT |
| ansi-styles@5.2.0 | MIT |
| aria-query@5.3.0 | Apache-2.0 |
| assertion-error@2.0.1 | MIT |
| baseline-browser-mapping@2.11.42 | Apache-2.0 |
| bidi-js@1.1.0 | MIT |
| braces@3.0.3 | MIT |
| browserslist@4.29.6 | MIT |
| caniuse-lite@1.0.30001830 | CC-BY-4.0 |
| chai@6.3.0 | MIT |
| chess.js@1.4.0 | BSD-2-Clause |
| convert-source-map@2.0.0 | MIT |
| css-tree@3.2.1 | MIT |
| csstype@3.2.4 | MIT |
| data-urls@7.0.0 | MIT |
| debug@4.4.3 | MIT |
| decimal.js@10.6.0 | MIT |
| dequal@2.0.3 | MIT |
| detect-libc@2.1.2 | Apache-2.0 |
| dom-accessibility-api@0.5.16 | MIT |
| electron-to-chromium@1.5.501 | ISC |
| enhanced-resolve@5.27.2 | MIT |
| entities@9.0.0 | BSD-2-Clause |
| es-module-lexer@2.3.2 | MIT |
| esbuild@0.28.2 | MIT |
| escalade@3.2.0 | MIT |
| estree-walker@3.0.3 | MIT |
| expect-type@1.4.0 | Apache-2.0 |
| fake-indexeddb@6.2.9 | Apache-2.0 |
| fdir@6.5.0 | MIT |
| fill-range@7.1.1 | MIT |
| gensync@1.0.0-beta.2 | MIT |
| graceful-fs@4.2.12 | BlueOak-1.0.0 |
| html-encoding-sniffer@6.0.0 | MIT |
| is-number@7.0.0 | MIT |
| is-potential-custom-element-name@1.0.1 | MIT |
| jiti@2.7.0 | MIT |
| js-tokens@4.0.0 | MIT |
| jsdom@29.1.1 | MIT |
| jsesc@3.1.0 | MIT |
| json5@2.2.3 | MIT |
| lightningcss-linux-x64-gnu@1.30.2 | MPL-2.0 |
| lightningcss-linux-x64-musl@1.30.2 | MPL-2.0 |
| lightningcss@1.30.2 | MPL-2.0 |
| lru-cache@11.5.4 | BlueOak-1.0.0 |
| lru-cache@5.1.1 | ISC |
| lz-string@1.5.0 | MIT |
| magic-string@0.30.21 | MIT |
| mdn-data@2.27.1 | CC0-1.0 |
| micromatch@4.0.8 | MIT |
| ms@2.1.3 | MIT |
| nanoid@3.3.20 | MIT |
| node-releases@2.0.67 | MIT |
| obug@2.2.1 | MIT |
| parse5@8.1.1 | MIT |
| pathe@2.0.3 | MIT |
| picocolors@1.1.1 | ISC |
| picomatch@2.3.2 | MIT |
| picomatch@4.0.7 | MIT |
| postcss@8.5.34 | MIT |
| pretty-format@27.5.1 | MIT |
| punycode@2.3.1 | MIT |
| react-dom@19.2.6 | MIT |
| react-is@17.0.2 | MIT |
| react-refresh@0.18.0 | MIT |
| react@19.2.6 | MIT |
| require-from-string@2.0.2 | MIT |
| rollup@4.70.0 | MIT |
| saxes@6.0.0 | ISC |
| scheduler@0.27.0 | MIT |
| semver@6.3.2 | ISC |
| siginfo@2.0.0 | ISC |
| source-map-js@1.3.0 | BSD-3-Clause |
| stackback@0.0.2 | MIT |
| std-env@4.3.0 | MIT |
| symbol-tree@3.2.4 | MIT |
| tailwindcss@4.1.17 | MIT |
| tapable@2.3.5 | MIT |
| tinybench@2.9.0 | MIT |
| tinyexec@1.4.0 | MIT |
| tinyglobby@0.2.17 | MIT |
| tinyrainbow@3.2.0 | MIT |
| tldts-core@7.6.4 | MIT |
| tldts@7.6.4 | MIT |
| to-regex-range@5.0.1 | MIT |
| tough-cookie@6.1.0 | BSD-3-Clause |
| tr46@6.0.0 | MIT |
| typescript@5.9.3 | Apache-2.0 |
| undici-types@6.21.0 | MIT |
| undici@7.30.5 | MIT |
| update-browserslist-db@1.4.0 | MIT |
| vite-plugin-singlefile@2.3.0 | MIT |
| vite@7.3.7 | MIT |
| vitest@4.1.12 | MIT |
| w3c-xmlserializer@5.0.0 | MIT |
| webidl-conversions@8.0.1 | BSD-2-Clause |
| whatwg-mimetype@5.0.0 | MIT |
| whatwg-url@16.0.1 | MIT |
| why-is-node-running@2.3.0 | MIT |
| xml-name-validator@5.0.0 | Apache-2.0 |
| xmlchars@2.2.0 | MIT |
| yallist@3.1.1 | ISC |
