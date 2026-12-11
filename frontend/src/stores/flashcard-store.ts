import { create } from "zustand";
import type { SrsCard } from "@/types";

interface FlashcardStore {
  cards: SrsCard[];
  index: number;
  flipped: boolean;
  reviewedCount: number;
  accent: "en-GB" | "en-US";
  setCards: (cards: SrsCard[]) => void;
  setAccent: (accent: "en-GB" | "en-US") => void;
  flip: () => void;
  next: () => void;
  reset: () => void;
}

export const useFlashcardStore = create<FlashcardStore>((set) => ({
  cards: [],
  index: 0,
  flipped: false,
  reviewedCount: 0,
  accent: "en-GB",
  setCards: (cards) => set({ cards, index: 0, flipped: false }),
  setAccent: (accent) => set({ accent }),
  flip: () => set((s) => ({ flipped: !s.flipped })),
  next: () =>
    set((s) => ({
      index: s.index + 1,
      flipped: false,
      reviewedCount: s.reviewedCount + 1,
    })),
  reset: () => set({ index: 0, flipped: false, reviewedCount: 0 }),
}));
