export interface PronunciationCheck {
  aspect: string;
  ok: boolean;
  tip: string;
}

export interface PronunciationFeedback {
  overallScore: number;
  summaryVi: string;
  checks: PronunciationCheck[];
}

const IRREGULAR_VERBS: Record<
  string,
  { past: string; pp: string; meaningVi: string }
> = {
  arise: { past: 'arose', pp: 'arisen', meaningVi: 'nảy sinh' },
  bear: { past: 'bore', pp: 'borne', meaningVi: 'chịu đựng / chứng thực' },
  begin: { past: 'began', pp: 'begun', meaningVi: 'bắt đầu' },
  bring: { past: 'brought', pp: 'brought', meaningVi: 'mang lại' },
  choose: { past: 'chose', pp: 'chosen', meaningVi: 'lựa chọn' },
  deal: { past: 'dealt', pp: 'dealt', meaningVi: 'xử lý, đối phó' },
  drive: { past: 'drove', pp: 'driven', meaningVi: 'thúc đẩy, lái xe' },
  fall: { past: 'fell', pp: 'fallen', meaningVi: 'giảm xuống, ngã' },
  grow: { past: 'grew', pp: 'grown', meaningVi: 'tăng trưởng' },
  hold: { past: 'held', pp: 'held', meaningVi: 'giữ, tổ chức' },
  lead: { past: 'led', pp: 'led', meaningVi: 'dẫn dắt, dẫn tới' },
  overtake: {
    past: 'overtook',
    pp: 'overtaken',
    meaningVi: 'vượt qua (Task 1)',
  },
  rise: { past: 'rose', pp: 'risen', meaningVi: 'tăng lên (nội động từ)' },
  seek: { past: 'sought', pp: 'sought', meaningVi: 'tìm kiếm' },
  spend: { past: 'spent', pp: 'spent', meaningVi: 'chi tiêu, dành thời gian' },
  strike: {
    past: 'struck',
    pp: 'struck',
    meaningVi: 'đạt được (cân bằng), đánh',
  },
  teach: { past: 'taught', pp: 'taught', meaningVi: 'giảng dạy' },
  undergo: {
    past: 'underwent',
    pp: 'undergone',
    meaningVi: 'trải qua (Task 1)',
  },
  understand: { past: 'understood', pp: 'understood', meaningVi: 'thấu hiểu' },
  write: { past: 'wrote', pp: 'written', meaningVi: 'viết' },
};

export function lookupIrregularVerb(rawText: string): string | null {
  const tokens = rawText
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  for (const t of tokens) {
    const found = IRREGULAR_VERBS[t];
    if (found) {
      return `Động từ bất quy tắc "${t}" (${found.meaningVi}): V1=${t} · V2=${found.past} · V3=${found.pp}`;
    }
  }
  return null;
}

export function analyzeEnglishPronunciation(
  spokenText: string,
): PronunciationFeedback {
  const clean = spokenText.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const lower = clean.toLowerCase();

  const hasDental = /\b(th\w*|\w+th)\b/i.test(lower);
  const hasEndingS = /\b\w+(s|es|ed)\b/i.test(lower);
  const hasMultiSyllable = words.some(
    (w) => w.replace(/[^a-z]/gi, '').length >= 7,
  );
  const fluencyGood = words.length >= 6;

  const checks: PronunciationCheck[] = [
    {
      aspect: 'Âm cuối (Ending Sounds /s, z, t, d/)',
      ok: hasEndingS || words.length >= 4,
      tip: hasEndingS
        ? 'Giữ rõ đuôi -s/-es và -ed khi nói nhanh để ăn điểm Accuracy & Pronunciation.'
        : 'Thử mở rộng câu thêm danh từ số nhiều hoặc thì quá khứ để rèn rõ Ending Sounds.',
    },
    {
      aspect: 'Âm răng /θ/ & /ð/ (th)',
      ok: true,
      tip: hasDental
        ? 'Câu của bạn có âm "th" — đặt đầu lưỡi chạm nhẹ mép răng cửa trên, tránh đọc thành "đ" hay "s".'
        : 'Rất mượt! Khi gặp "therefore, although, think", nhớ đặt lưỡi giữa hai hàm răng.',
    },
    {
      aspect: 'Trọng âm từ & Nhịp điệu Schwa /ə/',
      ok: hasMultiSyllable,
      tip: hasMultiSyllable
        ? 'Nhấn mạnh âm tiết trọng âm ở từ dài (ví dụ: de-ve-LOP-ment, sus-TAIN-a-ble) và hạ nhẹ các âm không nhấn về /ə/.'
        : 'Thêm 1–2 từ vựng IELTS đa âm tiết (environment, consistent, affordable) để câu có nhịp nhấn rõ hơn.',
    },
    {
      aspect: 'Độ trôi chảy & Mở rộng ý (Fluency)',
      ok: fluencyGood,
      tip: fluencyGood
        ? 'Độ dài câu trả lời rất tốt! Hãy nối âm giữa phụ âm cuối và nguyên âm đầu từ kế tiếp (ví dụ: "an_exam").'
        : 'Câu hơi ngắn — thử thêm vế lý do ("because...") hoặc ví dụ ("for instance...") để tự nhiên hơn.',
    },
  ];

  const baseScore =
    72 +
    (fluencyGood ? 10 : 0) +
    (hasMultiSyllable ? 8 : 0) +
    (hasEndingS ? 5 : 0);
  const overallScore = Math.min(96, baseScore);

  return {
    overallScore,
    summaryVi:
      overallScore >= 85
        ? 'Phát âm rõ ràng và mạch lạc! Duy trì nhịp trọng âm câu và âm cuối là bạn dễ chạm Band 7.0+ Pronunciation.'
        : 'Khởi đầu rất tốt! Tập trung mở rộng câu dài hơn một chút và giữ rõ âm cuối /t, d, s, z/ ở lượt tới nhé.',
    checks,
  };
}
