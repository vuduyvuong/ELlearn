import { gradeEnglishTranslationLayer1 } from './reading.utils';

describe('gradeEnglishTranslationLayer1', () => {
  const samples = [
    {
      en: 'Despite high initial costs, solar energy delivers substantial long-term savings.',
      bandNote: 'Band 7.0',
    },
  ];
  const keys = ['despite', 'initial', 'solar', 'long-term', 'savings'];

  it('returns 100 and EXACT_MATCH for an exact match ignoring punctuation/case', () => {
    const res = gradeEnglishTranslationLayer1(
      'despite high initial costs solar energy delivers substantial long-term savings',
      samples,
      keys,
    );
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
    expect(res.status).toBe('EXACT_MATCH');
  });

  it('passes strong paraphrases with high key token overlap', () => {
    const res = gradeEnglishTranslationLayer1(
      'Despite high initial installation costs, solar power brings major long-term savings.',
      samples,
      keys,
    );
    expect(res.passed).toBe(true);
    expect(res.matchedTokens).toContain('solar');
    expect(res.matchedTokens).toContain('savings');
  });

  it('fails very short or unrelated sentences', () => {
    const res = gradeEnglishTranslationLayer1('Solar is good.', samples, keys);
    expect(res.passed).toBe(false);
    expect(res.missingTokens.length).toBeGreaterThan(2);
  });
});
