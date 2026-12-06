import type { ReviewCard } from "./types";

export function scheduleReview(
  card: ReviewCard | undefined,
  quality: number,
  now = new Date(),
  id = "review",
): ReviewCard {
  const score = Math.max(0, Math.min(5, Math.round(quality)));
  const previous = card ?? { id, repetitions: 0, interval: 0, ease: 2.5, dueAt: now.toISOString() };
  const repetitions = score < 3 ? 0 : previous.repetitions + 1;
  const interval = score < 3 ? 1 : repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.max(1, Math.round(previous.interval * previous.ease));
  const ease = Math.max(1.3, previous.ease + 0.1 - (5 - score) * (0.08 + (5 - score) * 0.02));
  const due = new Date(now);
  due.setDate(due.getDate() + interval);

  return { id, repetitions, interval, ease, dueAt: due.toISOString(), lastQuality: score };
}

export function isReviewDue(card: ReviewCard, now = new Date()): boolean {
  return new Date(card.dueAt).getTime() <= now.getTime();
}