import type { SrsCard } from "@/types";
import { apiPost } from "./api-client";

const QUEUE_KEY = "ellearn_offline_srs_queue_v1";
const SNAPSHOT_KEY = "ellearn_offline_srs_cards_v1";

export interface QueuedSrsReview {
  vocabId: string;
  quality: 0 | 3 | 4 | 5;
  queuedAt: number;
}

export function getQueuedSrsReviews(): QueuedSrsReview[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedSrsReview[]) : [];
  } catch {
    return [];
  }
}

export function enqueueSrsReview(vocabId: string, quality: 0 | 3 | 4 | 5) {
  if (typeof window === "undefined") return;
  const list = getQueuedSrsReviews();
  list.push({ vocabId, quality, queuedAt: Date.now() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(list));
}

export function saveSrsSnapshot(cards: SrsCard[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(cards));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSrsSnapshot(): SrsCard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as SrsCard[]) : [];
  } catch {
    return [];
  }
}

export async function flushQueuedSrsReviews(token: string): Promise<number> {
  const list = getQueuedSrsReviews();
  if (list.length === 0) return 0;
  const remaining: QueuedSrsReview[] = [];
  let synced = 0;

  for (const item of list) {
    try {
      await apiPost(
        "/srs/review",
        { vocabId: item.vocabId, quality: item.quality },
        token,
      );
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return synced;
}
