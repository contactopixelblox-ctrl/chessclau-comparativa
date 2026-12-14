/* Stockfish.js 10.0.2 WebAssembly worker bootstrap.
 * Engine package: https://www.jsdelivr.com/package/npm/stockfish.js
 * Engine code is GPL-3.0; see chessclau-analysis/README.md.
 */
self.Module = self.Module || {};
self.Module.locateFile = function (path) {
  return 'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/' + path;
};
importScripts('https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.wasm.js');
