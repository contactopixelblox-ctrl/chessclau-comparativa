/* Stockfish 10.0.2 classic JavaScript engine.
 * The classic build avoids a separate WebAssembly download, which can fail
 * on mobile networks or embedded browsers. The engine runs inside this worker.
 * Stockfish is GPL-3.0; see the upstream package/license.
 */
const engineSources = [
  'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js',
  'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js'
];
let sourceIndex = 0;
function loadEngine() {
  try {
    importScripts(engineSources[sourceIndex]);
  } catch (error) {
    sourceIndex += 1;
    if (sourceIndex < engineSources.length) {
      loadEngine();
    } else {
      self.postMessage('error: Stockfish could not load from either CDN. Check connection or browser content blocking. ' + String(error && error.message || error));
    }
  }
}
loadEngine();
