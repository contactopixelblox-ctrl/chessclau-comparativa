import { search, type SearchOptions } from "./engineCore";

self.onmessage = (e: MessageEvent<{ id: number; fen: string; opts: SearchOptions }>) => {
  const { id, fen, opts } = e.data;
  try {
    (self as unknown as Worker).postMessage({ id, result: search(fen, opts) });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
