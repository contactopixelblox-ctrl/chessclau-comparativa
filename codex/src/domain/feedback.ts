export function playMoveFeedback(enabled: boolean, capture = false): void {
  if (!enabled) return;
  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = capture ? 520 : 390;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.105);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.11);
    oscillator.onended = () => void context.close();
  } catch {
    // Audio is an optional enhancement; a blocked context must not interrupt a move.
  }
}

export function vibrateMoveFeedback(enabled: boolean): void {
  if (!enabled || !("vibrate" in navigator)) return;
  navigator.vibrate(12);
}