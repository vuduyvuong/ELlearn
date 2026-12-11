import type { IeltsLevel } from "@/types";

export const ALL_IELTS_LEVELS: IeltsLevel[] = [
  "FOUNDATION",
  "BAND_5",
  "BAND_6",
  "BAND_7",
  "BAND_8",
];

export interface IeltsLevelMeta {
  level: IeltsLevel;
  shortLabel: string;
  bandRange: string;
  cefr: string;
  titleVi: string;
  subtitleVi: string;
  accentHex: string;
  softBg: string;
  sealMark: string;
}

export const IELTS_LEVEL_INFO: Record<IeltsLevel, IeltsLevelMeta> = {
  FOUNDATION: {
    level: "FOUNDATION",
    shortLabel: "Foundation",
    bandRange: "3.5 – 4.5",
    cefr: "A2 – B1",
    titleVi: "IELTS Foundation",
    subtitleVi: "44 âm IPA, trọng âm, các thì cốt lõi & Speaking Part 1–2",
    accentHex: "#1f4e3d",
    softBg: "bg-[#1f4e3d]/10 text-[#1f4e3d] border-[#1f4e3d]/30",
    sealMark: "4.5",
  },
  BAND_5: {
    level: "BAND_5",
    shortLabel: "Band 5.5",
    bandRange: "5.0 – 5.5",
    cefr: "B1+",
    titleVi: "IELTS Target 5.5",
    subtitleVi: "Câu bị động, nhượng bộ, dữ liệu Task 1 & kỹ năng Reading/Listening",
    accentHex: "#1f5666",
    softBg: "bg-[#1f5666]/10 text-[#1f5666] border-[#1f5666]/30",
    sealMark: "5.5",
  },
  BAND_6: {
    level: "BAND_6",
    shortLabel: "Band 6.5",
    bandRange: "6.0 – 6.5",
    cefr: "B2",
    titleVi: "IELTS Target 6.5",
    subtitleVi: "Mệnh đề phân từ, Nominalization, Paraphrasing & Reading Academic",
    accentHex: "#1b365d",
    softBg: "bg-[#1b365d]/10 text-[#1b365d] border-[#1b365d]/30",
    sealMark: "6.5",
  },
  BAND_7: {
    level: "BAND_7",
    shortLabel: "Band 7.5",
    bandRange: "7.0 – 7.5",
    cefr: "C1",
    titleVi: "IELTS Target 7.5",
    subtitleVi: "Đảo ngữ nâng cao, Collocations C1, lập luận phản biện & Fluency",
    accentHex: "#a67c2e",
    softBg: "bg-[#a67c2e]/12 text-[#7d5b1b] border-[#a67c2e]/35",
    sealMark: "7.5",
  },
  BAND_8: {
    level: "BAND_8",
    shortLabel: "Band 8.0+",
    bandRange: "8.0 – 9.0",
    cefr: "C2",
    titleVi: "IELTS Mastery 8.0+",
    subtitleVi: "Đỉnh cao học thuật C2, Lexical Precision, Register & Chiến thuật 8.5+",
    accentHex: "#8b2635",
    softBg: "bg-[#8b2635]/10 text-[#8b2635] border-[#8b2635]/30",
    sealMark: "8+",
  },
};

export const ELLEARN_STATS = {
  bands: 5,
  lessons: 25,
  vocabulary: 200,
  grammarPatterns: 50,
  grammarExercises: 150,
  ipaSymbols: 44,
  wordRoots: 30,
  phrasalVerbs: 40,
  tests: 30,
};
