export type FsrsRating = 0 | 3 | 4 | 5;
export type FsrsCardState = 'NEW' | 'LEARNING' | 'REVIEW' | 'RELEARNING';

export interface FsrsState {
  stability: number;
  difficulty: number;
  interval: number;
  reps: number;
  lapses: number;
  state: FsrsCardState;
  ease: number;
}

export interface FsrsResult extends FsrsState {
  repetitions: number;
  dueDate: Date;
}

const INITIAL_STABILITY: Record<FsrsRating, number> = {
  0: 0.4,
  3: 1.2,
  4: 3.1,
  5: 6.8,
};

const INITIAL_DIFFICULTY: Record<FsrsRating, number> = {
  0: 7.2,
  3: 6.1,
  4: 4.9,
  5: 3.6,
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function ratingGrade(q: FsrsRating): number {
  if (q === 0) return 1;
  if (q === 3) return 2;
  if (q === 4) return 3;
  return 4;
}

export function calculateFsrs(
  prev: Partial<FsrsState> | null | undefined,
  quality: FsrsRating,
  elapsedDays = 1,
  now = new Date(),
): FsrsResult {
  const isNew = !prev || (prev.reps ?? 0) === 0 || prev.state === 'NEW';
  const grade = ratingGrade(quality);

  let stability: number;
  let difficulty: number;
  let reps = prev?.reps ?? 0;
  let lapses = prev?.lapses ?? 0;
  let state: FsrsCardState = (prev?.state as FsrsCardState) ?? 'NEW';

  if (isNew) {
    stability = INITIAL_STABILITY[quality];
    difficulty = INITIAL_DIFFICULTY[quality];
    if (quality === 0) {
      lapses += 1;
      reps = 0;
      state = 'RELEARNING';
    } else {
      reps = 1;
      state = quality === 3 ? 'LEARNING' : 'REVIEW';
    }
  } else {
    const prevS = Math.max(
      0.3,
      prev.stability ?? Math.max(1, prev.interval ?? 1),
    );
    const prevD = clamp(prev.difficulty ?? 5.0, 1.0, 10.0);
    const nextD = prevD - 0.65 * (grade - 3);
    difficulty = Number(clamp(0.9 * nextD + 0.1 * 4.9, 1.0, 10.0).toFixed(2));

    if (quality === 0) {
      lapses += 1;
      reps = 0;
      state = 'RELEARNING';
      stability = Number(Math.max(0.4, prevS * 0.28).toFixed(2));
    } else {
      reps += 1;
      state = 'REVIEW';
      const safeElapsed = Math.max(0.5, elapsedDays);
      const retrievability = Math.pow(1 + safeElapsed / (9 * prevS), -1);
      const difficultyFactor = Math.max(0.45, (11 - difficulty) / 6);
      const hardPenalty = quality === 3 ? 0.8 : 1.0;
      const easyBonus = quality === 5 ? 1.35 : 1.0;
      const gain =
        1 +
        0.55 *
          difficultyFactor *
          Math.pow(prevS, -0.18) *
          (Math.exp(1.1 * (1 - retrievability)) - 1 + 0.85) *
          hardPenalty *
          easyBonus;

      stability = Number(clamp(prevS * gain, 1, 3650).toFixed(2));
    }
  }

  const interval =
    quality === 0
      ? 1
      : quality === 3
        ? Math.max(1, Math.round(stability * 0.85))
        : Math.max(1, Math.round(stability));

  const prevEase = prev?.ease ?? 2.5;
  const sm2Delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const ease = Number(clamp(prevEase + sm2Delta, 1.3, 2.8).toFixed(2));
  const dueDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    stability,
    difficulty,
    interval,
    reps,
    repetitions: reps,
    lapses,
    state,
    ease,
    dueDate,
  };
}
