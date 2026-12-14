import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2';

env.allowLocalModels = false;
env.useBrowserCache = true;

let transcriber = null;
let loadingPromise = null;
let cancelled = false;

async function getModel() {
  if (transcriber) return transcriber;
  if (!loadingPromise) {
    loadingPromise = pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
      progress_callback(progress) {
        self.postMessage({ type: 'progress', progress });
      }
    });
  }
  try {
    transcriber = await loadingPromise;
    return transcriber;
  } catch (error) {
    loadingPromise = null;
    throw error;
  }
}

self.onmessage = async (event) => {
  const { type, audio, sampleRate } = event.data || {};
  if (type === 'cancel') {
    cancelled = true;
    return;
  }
  if (type !== 'transcribe' || !(audio instanceof Float32Array)) return;
  cancelled = false;
  try {
    self.postMessage({ type: 'status', message: 'Cargando el modelo de voz…' });
    const model = await getModel();
    if (cancelled) return;
    self.postMessage({ type: 'status', message: 'Reconociendo el habla…' });
    const result = await model(audio, {
      sampling_rate: sampleRate || 16000,
      return_timestamps: 'chunk',
      chunk_length_s: 30,
      stride_length_s: 5
    });
    if (!cancelled) self.postMessage({ type: 'result', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'Error desconocido en Whisper.' });
  }
};
