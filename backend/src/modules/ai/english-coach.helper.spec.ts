import {
  analyzeEnglishPronunciation,
  lookupIrregularVerb,
} from './english-coach.helper';

describe('english-coach.helper', () => {
  it('looks up common IELTS irregular verbs accurately', () => {
    const res = lookupIrregularVerb('How do I conjugate overtake in Task 1?');
    expect(res).toContain('overtook');
    expect(res).toContain('overtaken');
  });

  it('returns 4 structured pronunciation checks with overall score', () => {
    const feedback = analyzeEnglishPronunciation(
      'Although public transport requires investment, it dramatically reduces emissions.',
    );
    expect(feedback.overallScore).toBeGreaterThanOrEqual(80);
    expect(feedback.checks).toHaveLength(4);
  });
});
