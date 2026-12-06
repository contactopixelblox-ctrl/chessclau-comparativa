/** Repetición espaciada tipo SM-2 simplificado. Calidad 0–5 (como en SM-2). */
export type CardKind = "puzzle" | "opening" | "concept";

export interface Card {
  id: string;
  kind: CardKind;
  ease: number;
  interval: number; // días
  reps: number;
  lapses: number;
  due: number; // ms epoch
  last: number;
}

export const DAY = 86_400_000;

export function newCard(id: string, kind: CardKind, now = Date.now()): Card {
  return { id, kind, ease: 2.5, interval: 0, reps: 0, lapses: 0, due: now, last: 0 };
}

export function reviewCard(card: Card, quality: number, now = Date.now()): Card {
  const q = Math.max(0, Math.min(5, quality));
  let { ease, interval, reps, lapses } = card;
  if (q < 3) {
    reps = 0;
    lapses += 1;
    interval = 0;
    return { ...card, ease: Math.max(1.3, ease - 0.2), reps, lapses, interval, due: now + 10 * 60_000, last: now };
  }
  reps += 1;
  interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
  ease = Math.max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return { ...card, ease, interval, reps, lapses, due: now + interval * DAY, last: now };
}

export function isDue(card: Card, now = Date.now()): boolean {
  return card.due <= now;
}

export function dueCards(cards: Record<string, Card>, now = Date.now()): Card[] {
  return Object.values(cards)
    .filter((c) => isDue(c, now))
    .sort((a, b) => a.due - b.due);
}

/** Calidad según el resultado de un ejercicio. */
export function qualityFrom(ok: boolean, mistakes: number, hinted: boolean): number {
  if (!ok) return 1;
  if (hinted) return 3;
  if (mistakes === 0) return 5;
  if (mistakes === 1) return 4;
  return 3;
}
