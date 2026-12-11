import { calculateFsrs } from './fsrs';

describe('calculateFsrs', () => {
  it('initializes a new card with longer interval on Easy than Hard', () => {
    const hard = calculateFsrs(null, 3, 1);
    const good = calculateFsrs(null, 4, 1);
    const easy = calculateFsrs(null, 5, 1);

    expect(hard.interval).toBeGreaterThanOrEqual(1);
    expect(good.interval).toBeGreaterThan(hard.interval);
    expect(easy.interval).toBeGreaterThan(good.interval);
    expect(good.state).toBe('REVIEW');
  });

  it('marks lapsed card as RELEARNING and resets reps on Again (0)', () => {
    const afterGood = calculateFsrs(null, 4, 1);
    const afterLapse = calculateFsrs(afterGood, 0, 3);

    expect(afterLapse.state).toBe('RELEARNING');
    expect(afterLapse.reps).toBe(0);
    expect(afterLapse.lapses).toBe(1);
    expect(afterLapse.interval).toBe(1);
  });
});
