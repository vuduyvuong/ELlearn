export interface TranslationSampleAnswer {
  en: string;
  bandNote?: string;
}

export type TranslationGradeStatus =
  'EXACT_MATCH' | 'HIGH_ACCURACY' | 'PARTIAL' | 'NEEDS_WORK';

export interface Layer1GradeResult {
  score: number;
  passed: boolean;
  status: TranslationGradeStatus;
  matchedTokens: string[];
  missingTokens: string[];
  feedbackVi: string;
}

function tokenizeEnglish(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'to',
  'of',
  'in',
  'on',
  'for',
  'is',
  'are',
  'was',
  'were',
  'and',
  'or',
  'that',
  'this',
  'it',
  'be',
  'as',
  'at',
]);

export function gradeEnglishTranslationLayer1(
  userAnswer: string,
  sampleAnswers: TranslationSampleAnswer[],
  keyTokens: string[],
): Layer1GradeResult {
  const userTokens = tokenizeEnglish(userAnswer);
  const userTokenSet = new Set(userTokens);
  const normalizedUser = userTokens.join(' ');

  for (const sample of sampleAnswers) {
    if (tokenizeEnglish(sample.en).join(' ') === normalizedUser) {
      return {
        score: 100,
        passed: true,
        status: 'EXACT_MATCH',
        matchedTokens: keyTokens,
        missingTokens: [],
        feedbackVi:
          'Tuyệt vời! Câu dịch của bạn trùng khớp hoàn toàn với câu mẫu chuẩn IELTS.',
      };
    }
  }

  const matchedTokens: string[] = [];
  const missingTokens: string[] = [];
  for (const rawKey of keyTokens) {
    const normKey = rawKey.toLowerCase().trim();
    const stem =
      normKey.length > 4 ? normKey.slice(0, normKey.length - 1) : normKey;
    const hit =
      userTokenSet.has(normKey) ||
      userTokens.some((t) => t.startsWith(stem) || normKey.startsWith(t));
    if (hit) {
      matchedTokens.push(rawKey);
    } else {
      missingTokens.push(rawKey);
    }
  }

  const keyScore =
    keyTokens.length > 0 ? matchedTokens.length / keyTokens.length : 0;

  let bestOverlap = 0;
  const userContent = userTokens.filter((t) => !STOP_WORDS.has(t));
  for (const sample of sampleAnswers) {
    const sampleContent = tokenizeEnglish(sample.en).filter(
      (t) => !STOP_WORDS.has(t),
    );
    if (sampleContent.length === 0) continue;
    const sampleSet = new Set(sampleContent);
    const hits = userContent.filter((t) => sampleSet.has(t)).length;
    const recall = hits / sampleSet.size;
    const precision = userContent.length > 0 ? hits / userContent.length : 0;
    const f1 =
      recall + precision > 0
        ? (2 * recall * precision) / (recall + precision)
        : 0;
    if (f1 > bestOverlap) bestOverlap = f1;
  }

  const lengthRatio =
    sampleAnswers.length > 0
      ? Math.min(
          1,
          userTokens.length /
            Math.max(4, tokenizeEnglish(sampleAnswers[0].en).length * 0.65),
        )
      : 1;

  const rawScore = Math.round(
    (keyScore * 0.58 + bestOverlap * 0.42) * lengthRatio * 100,
  );
  const score = Math.max(5, Math.min(98, rawScore));
  const passed = score >= 68;

  let status: TranslationGradeStatus = 'NEEDS_WORK';
  let feedbackVi =
    'Câu dịch còn thiếu khá nhiều ý trọng tâm hoặc chưa đúng cấu trúc mục tiêu. Hãy tham khảo gợi ý từ vựng & câu mẫu bên dưới nhé.';

  if (score >= 85) {
    status = 'HIGH_ACCURACY';
    feedbackVi =
      'Rất ấn tượng! Bạn đã truyền tải trọn vẹn ý chính và dùng đúng từ khóa học thuật IELTS.';
  } else if (score >= 68) {
    status = 'PARTIAL';
    feedbackVi =
      'Đạt yêu cầu! Bạn đã nắm đúng ý cốt lõi — đối chiếu câu mẫu Band 7.5+ bên dưới để trau chuốt collocation mượt hơn.';
  }

  return {
    score,
    passed,
    status,
    matchedTokens,
    missingTokens,
    feedbackVi,
  };
}
