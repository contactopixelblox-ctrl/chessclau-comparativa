/* Stockfish.js 10.0.2 WebAssembly worker bootstrap.
 * Engine package: https://www.jsdelivr.com/package/npm/stockfish.js
 * Engine code is GPL-3.0; see chessclau-analysis/README.md.
 */
self.Module = self.Module || {};
var engineBase = 'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/';
self.Module.locateFile = function (path) {
  return engineBase + path;
};
try {
  importScripts(engineBase + 'stockfish.wasm.js');
} catch (primaryError) {
  engineBase = 'https://unpkg.com/stockfish.js@10.0.2/';
  self.Module.locateFile = function (path) {
    return engineBase + path;
  };
  try {
    importScripts(engineBase + 'stockfish.wasm.js');
  } catch (fallbackError) {
    self.postMessage('error: Stockfish download failed from both CDNs. ' + String(fallbackError && fallbackError.message || fallbackError));
    throw fallbackError;
  }
}
