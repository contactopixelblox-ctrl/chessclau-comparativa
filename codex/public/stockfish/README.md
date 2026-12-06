# Stockfish bundle

- Upstream project: https://github.com/nmrugg/stockfish.js
- Release: `v19.0.1`
- Build: `stockfish-19-lite-single` (lite neural net, one thread, WASM)
- License: GPL-3.0; full text is in `COPYING.txt`.
- Matching source/release: https://github.com/nmrugg/stockfish.js/tree/v19.0.1 and https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1
- Upstream engine source: https://github.com/official-stockfish/Stockfish
- Upstream authors and network credits: https://github.com/nmrugg/stockfish.js/blob/v19.0.1/AUTHORS

SHA-256 checksums of the unmodified files:

```text
ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a  stockfish-19-lite-single.js
ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de  stockfish-19-lite-single.wasm
```

The `.js` and `.wasm` must stay together with their matching filenames. The single-threaded build does not require cross-origin isolation headers. Keep this notice and `COPYING.txt` when redistributing the app.