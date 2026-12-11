import { sanitizePlainText, timingSafeCompare } from './security.util';

describe('security.util', () => {
  it('compares matching and non-matching secrets safely', () => {
    expect(timingSafeCompare('secret-123', 'secret-123')).toBe(true);
    expect(timingSafeCompare('secret-123', 'secret-124')).toBe(false);
    expect(timingSafeCompare('short', 'much-longer')).toBe(false);
  });

  it('strips angle brackets and collapses whitespace', () => {
    expect(sanitizePlainText('  <script>Hello   IELTS</script>  ')).toBe(
      'scriptHello IELTS/script',
    );
  });
});
