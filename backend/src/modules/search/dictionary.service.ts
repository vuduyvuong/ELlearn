import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';

export interface DictionaryDefinition {
  meaningVi: string;
  definitionEn: string;
  usagePattern: string;
  register?: string;
  exampleEn: string;
  exampleVi: string;
}

export interface DictionaryMeaningGroup {
  partOfSpeech: string;
  partOfSpeechVi: string;
  definitions: DictionaryDefinition[];
}

export interface DictionarySynonym {
  word: string;
  nuanceVi: string;
  level?: string;
}

export interface DictionaryAntonym {
  word: string;
  meaningVi: string;
}

export interface DictionaryCollocation {
  phrase: string;
  meaningVi: string;
}

export interface DictionaryWordFamilyItem {
  word: string;
  partOfSpeech: string;
  meaningVi: string;
}

export interface DictionaryEntry {
  word: string;
  phoneticUk: string;
  phoneticUs: string;
  cefrLevel: string;
  ieltsBand: string;
  summaryVi: string;
  meanings: DictionaryMeaningGroup[];
  synonyms: DictionarySynonym[];
  antonyms: DictionaryAntonym[];
  collocations: DictionaryCollocation[];
  wordFamily: DictionaryWordFamilyItem[];
  commonMistakesVi: string;
  source: 'hybrid-ai' | 'curriculum-db' | 'free-dictionary';
  curriculumMatch?: {
    id: string;
    level: string;
    lessonSlug?: string | null;
    lessonTitle?: string | null;
  } | null;
}

interface FreeDictApiMeaning {
  partOfSpeech?: string;
  definitions?: {
    definition?: string;
    example?: string;
    synonyms?: string[];
    antonyms?: string[];
  }[];
  synonyms?: string[];
  antonyms?: string[];
}

interface FreeDictApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: FreeDictApiMeaning[];
}

const POS_VI_MAP: Record<string, string> = {
  noun: 'Danh từ',
  verb: 'Động từ',
  adjective: 'Tính từ',
  adverb: 'Trạng từ',
  preposition: 'Giới từ',
  conjunction: 'Liên từ',
  pronoun: 'Đại từ',
  interjection: 'Thán từ',
  'phrasal verb': 'Cụm động từ',
  idiom: 'Thành ngữ',
};

function toPosVi(pos: string): string {
  const key = pos.trim().toLowerCase();
  return POS_VI_MAP[key] ?? pos;
}

function cleanJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

@Injectable()
export class DictionaryService {
  private readonly logger = new Logger(DictionaryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async lookup(rawWord: string): Promise<DictionaryEntry> {
    const normalized = rawWord.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!normalized) {
      throw new BadRequestException('Vui lòng nhập từ tiếng Anh cần tra cứu.');
    }

    const wordKey = normalized.toLowerCase();
    const cacheKey = `dict:v1:${wordKey}`;
    const cached = this.cache.get<DictionaryEntry>(cacheKey);
    if (cached) {
      void this.touchDbLookupCount(wordKey);
      return cached;
    }

    const [dbCached, dbVocab, dbPhrasal] = await Promise.all([
      this.prisma.dictionaryCache.findUnique({ where: { wordKey } }),
      this.prisma.vocabulary.findFirst({
        where: { word: { equals: normalized, mode: 'insensitive' } },
        include: { lesson: { select: { slug: true, title: true } } },
      }),
      this.prisma.phrasalVerb.findFirst({
        where: { phrase: { equals: normalized, mode: 'insensitive' } },
      }),
    ]);

    const curriculumMatch = dbVocab
      ? {
          id: dbVocab.id,
          level: dbVocab.level,
          lessonSlug: dbVocab.lesson?.slug ?? null,
          lessonTitle: dbVocab.lesson?.title ?? null,
        }
      : null;

    // 0. Return persisted Neon DB cache immediately (~20-40ms, 0 Gemini tokens!)
    if (
      dbCached &&
      dbCached.entryJson &&
      typeof dbCached.entryJson === 'object'
    ) {
      const persisted = {
        ...(dbCached.entryJson as unknown as DictionaryEntry),
        curriculumMatch,
      };
      this.cache.set(cacheKey, persisted, 24 * 60 * 60_000);
      void this.touchDbLookupCount(wordKey);
      return persisted;
    }

    // 1. Try Gemini structured bilingual Oxford-grade dictionary entry
    const aiEntry = await this.fetchGeminiDictionary(
      normalized,
      dbVocab
        ? `${dbVocab.word} (${dbVocab.partOfSpeech}, ${dbVocab.phoneticUk}): ${dbVocab.meaningVi}. Collocations: ${dbVocab.collocations ?? ''}. Word family: ${dbVocab.wordFamily ?? ''}. Example: ${dbVocab.exampleEn ?? ''}`
        : dbPhrasal
          ? `${dbPhrasal.phrase} (phrasal verb): ${dbPhrasal.meaningVi}. Academic synonym: ${dbPhrasal.academicSynonym ?? ''}`
          : '',
    );

    if (aiEntry) {
      const enriched: DictionaryEntry = {
        ...aiEntry,
        curriculumMatch,
        source: 'hybrid-ai',
      };
      this.cache.set(cacheKey, enriched, 24 * 60 * 60_000);
      void this.persistToDbCache(wordKey, enriched);
      return enriched;
    }

    // 2. Fallback to Free Dictionary API + Local DB
    const freeEntry = await this.fetchFreeDictionary(normalized);
    if (freeEntry) {
      const merged: DictionaryEntry = {
        ...freeEntry,
        phoneticUk: dbVocab?.phoneticUk || freeEntry.phoneticUk,
        phoneticUs: dbVocab?.phoneticUs || freeEntry.phoneticUs,
        summaryVi:
          dbVocab?.meaningVi || dbPhrasal?.meaningVi || freeEntry.summaryVi,
        curriculumMatch,
        source: 'free-dictionary',
      };
      this.cache.set(cacheKey, merged, 6 * 60 * 60_000);
      void this.persistToDbCache(wordKey, merged);
      return merged;
    }

    // 3. Fallback purely to Local Curriculum DB if matched
    if (dbVocab) {
      const localEntry = this.buildFromDbVocab(dbVocab, curriculumMatch);
      this.cache.set(cacheKey, localEntry, 60 * 60_000);
      return localEntry;
    }

    if (dbPhrasal) {
      const phrasalEntry: DictionaryEntry = {
        word: dbPhrasal.phrase,
        phoneticUk: '',
        phoneticUs: '',
        cefrLevel: 'B2',
        ieltsBand: 'Band 6.0–7.5',
        summaryVi: dbPhrasal.meaningVi,
        meanings: [
          {
            partOfSpeech: 'phrasal verb',
            partOfSpeechVi: 'Cụm động từ',
            definitions: [
              {
                meaningVi: dbPhrasal.meaningVi,
                definitionEn: dbPhrasal.academicSynonym
                  ? `Informal/spoken equivalent of "${dbPhrasal.academicSynonym}".`
                  : dbPhrasal.meaningVi,
                usagePattern: `${dbPhrasal.phrase} + object / context`,
                register: 'Speaking / Semi-formal',
                exampleEn: dbPhrasal.exampleEn || '',
                exampleVi: dbPhrasal.exampleVi || '',
              },
            ],
          },
        ],
        synonyms: dbPhrasal.academicSynonym
          ? [
              {
                word: dbPhrasal.academicSynonym,
                nuanceVi:
                  'Từ học thuật thay thế dùng trong IELTS Writing Task 2',
                level: 'C1',
              },
            ]
          : [],
        antonyms: [],
        collocations: [],
        wordFamily: [],
        commonMistakesVi:
          'Trong IELTS Academic Writing, nên ưu tiên từ đồng nghĩa học thuật thay vì phrasal verb quá thân mật.',
        source: 'curriculum-db',
        curriculumMatch: null,
      };
      this.cache.set(cacheKey, phrasalEntry, 60 * 60_000);
      return phrasalEntry;
    }

    throw new BadRequestException(
      `Không tìm thấy từ "${normalized}". Hãy kiểm tra lại chính tả tiếng Anh nhé!`,
    );
  }

  private async touchDbLookupCount(wordKey: string): Promise<void> {
    try {
      await this.prisma.dictionaryCache.updateMany({
        where: { wordKey },
        data: {
          lookupCount: { increment: 1 },
          lastLookupAt: new Date(),
        },
      });
    } catch {
      // Non-critical metrics update
    }
  }

  private async persistToDbCache(
    wordKey: string,
    entry: DictionaryEntry,
  ): Promise<void> {
    try {
      const primaryPos = entry.meanings[0]?.partOfSpeech || '';
      const jsonPayload = JSON.parse(JSON.stringify(entry)) as object;
      await this.prisma.dictionaryCache.upsert({
        where: { wordKey },
        update: {
          word: entry.word,
          phoneticUk: entry.phoneticUk || '',
          partOfSpeech: primaryPos,
          summaryVi: entry.summaryVi || '',
          cefrLevel: entry.cefrLevel || '',
          entryJson: jsonPayload,
          source: entry.source,
          lookupCount: { increment: 1 },
          lastLookupAt: new Date(),
        },
        create: {
          wordKey,
          word: entry.word,
          phoneticUk: entry.phoneticUk || '',
          partOfSpeech: primaryPos,
          summaryVi: entry.summaryVi || '',
          cefrLevel: entry.cefrLevel || '',
          entryJson: jsonPayload,
          source: entry.source,
          lookupCount: 1,
          lastLookupAt: new Date(),
        },
      });
    } catch (err) {
      this.logger.warn(`persistToDbCache(${wordKey}) failed: ${String(err)}`);
    }
  }

  private async fetchGeminiDictionary(
    word: string,
    dbHint: string,
  ): Promise<Omit<DictionaryEntry, 'source' | 'curriculumMatch'> | null> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;

    const prompt = `Bạn là nhà biên soạn từ điển Oxford/Cambridge song ngữ Anh–Việt & Việt–Anh chuyên sâu cho người Việt luyện thi IELTS.
Người dùng vừa nhập từ/cụm từ: "${word}".
${dbHint ? `Gợi ý học liệu sẵn có: ${dbHint}\n` : ''}
QUY TẮC XỬ LÝ NGÔN NGỮ ĐẦU VÀO (RẤT QUAN TRỌNG):
- Nếu "${word}" là **tiếng Việt** (ví dụ: "Hoa mai", "kiên cường", "ô nhiễm môi trường"):
  + Tự động dịch sang **từ/cụm từ tiếng Anh chuẩn xác, tự nhiên nhất** (ví dụ "Hoa mai" → "apricot blossom", "kiên cường" → "resilient").
  + Đặt từ tiếng Anh đó vào trường "word", đặt phiên âm IPA Anh–Anh / Anh–Mỹ THẬT của từ tiếng Anh đó vào "phoneticUk" và "phoneticUs" (TUYỆT ĐỐI KHÔNG bịa phiên âm IPA cho chữ tiếng Việt!).
  + Ghi rõ nghĩa tiếng Việt gốc ở "summaryVi" (ví dụ: "Hoa mai — loài hoa vàng nở dịp Tết ở miền Nam Việt Nam").
- Nếu "${word}" là **tiếng Anh** (ví dụ: "due", "mitigate", "carry out"):
  + Chuẩn hóa chữ thường tự nhiên ở "word" (trừ danh từ riêng), cung cấp đầy đủ phiên âm IPA UK/US thật.

Trả về DUY NHẤT một đối tượng JSON hợp lệ (không markdown, không văn bản ngoài JSON) theo đúng cấu trúc:
{
  "word": "từ tiếng Anh chuẩn",
  "phoneticUk": "/.../",
  "phoneticUs": "/.../",
  "cefrLevel": "A1|A2|B1|B2|C1|C2",
  "ieltsBand": "VD: Band 6.5–7.5",
  "summaryVi": "Nghĩa tiếng Việt cốt lõi ngắn gọn (1 câu)",
  "meanings": [
    {
      "partOfSpeech": "noun|verb|adjective|adverb|preposition|phrasal verb|idiom",
      "partOfSpeechVi": "Danh từ|Động từ|Tính từ|Trạng từ|Giới từ|Cụm động từ|Thành ngữ",
      "definitions": [
        {
          "meaningVi": "Nghĩa tiếng Việt rõ ràng",
          "definitionEn": "Định nghĩa Anh-Anh ngắn gọn chuẩn Oxford",
          "usagePattern": "Cấu trúc & cách dùng cụ thể (VD: due to + N, be due to + V, mitigate + N)",
          "register": "Formal / Academic / Neutral / Informal",
          "exampleEn": "Câu ví dụ tiếng Anh chuẩn IELTS tự nhiên",
          "exampleVi": "Dịch tiếng Việt tự nhiên của câu ví dụ"
        }
      ]
    }
  ],
  "synonyms": [
    {
      "word": "từ đồng nghĩa tiếng Anh",
      "nuanceVi": "Phân biệt sắc thái ngắn gọn so với từ gốc",
      "level": "B2|C1|C2"
    }
  ],
  "antonyms": [
    {
      "word": "từ trái nghĩa tiếng Anh",
      "meaningVi": "Nghĩa ngắn gọn"
    }
  ],
  "collocations": [
    {
      "phrase": "cụm từ tiếng Anh hay đi kèm",
      "meaningVi": "Nghĩa cụm từ"
    }
  ],
  "wordFamily": [
    {
      "word": "từ cùng gốc",
      "partOfSpeech": "noun|verb|adj|adv",
      "meaningVi": "Nghĩa ngắn"
    }
  ],
  "commonMistakesVi": "1-2 câu ngắn về lỗi sai người Việt hay gặp về giới từ, loại từ hoặc ngữ cảnh dùng từ này."
}

Yêu cầu ngắn gọn để không bị cắt JSON:
- Tối đa 3 loại từ phổ biến nhất trong "meanings", mỗi loại từ 1-2 nghĩa chính.
- Cung cấp 3-5 "synonyms", 1-3 "antonyms" (nếu có), 3-5 "collocations", 2-4 "wordFamily".`;

    const models = Array.from(
      new Set([
        ...(process.env.GEMINI_MODEL?.trim()
          ? [process.env.GEMINI_MODEL.trim()]
          : []),
        'gemini-3.5-flash-lite',
        'gemini-3.8-flash',
      ]),
    );

    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 2400,
                responseMimeType: 'application/json',
                thinkingConfig: { thinkingLevel: 'MINIMAL' },
              },
            }),
            signal: AbortSignal.timeout(18_000),
          },
        );
        if (!res.ok) {
          this.logger.warn(`Dictionary Gemini (${model}) HTTP ${res.status}`);
          continue;
        }
        const json = (await res.json()) as {
          candidates?: {
            content?: { parts?: { text?: string; thought?: boolean }[] };
          }[];
        };
        const parts = json.candidates?.[0]?.content?.parts ?? [];
        const rawText = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('')
          .trim();
        if (!rawText) continue;

        const parsed = JSON.parse(cleanJsonText(rawText)) as Partial<
          Omit<DictionaryEntry, 'source' | 'curriculumMatch'>
        >;
        if (
          !parsed.word ||
          !Array.isArray(parsed.meanings) ||
          parsed.meanings.length === 0
        ) {
          continue;
        }

        return {
          word: String(parsed.word),
          phoneticUk: String(parsed.phoneticUk || ''),
          phoneticUs: String(parsed.phoneticUs || parsed.phoneticUk || ''),
          cefrLevel: String(parsed.cefrLevel || 'B2'),
          ieltsBand: String(parsed.ieltsBand || 'Band 6.0–7.5'),
          summaryVi: String(parsed.summaryVi || ''),
          meanings: parsed.meanings.slice(0, 5).map((m) => ({
            partOfSpeech: String(m.partOfSpeech || 'noun'),
            partOfSpeechVi: String(
              m.partOfSpeechVi || toPosVi(String(m.partOfSpeech || 'noun')),
            ),
            definitions: (Array.isArray(m.definitions) ? m.definitions : [])
              .slice(0, 4)
              .map((d) => ({
                meaningVi: String(d.meaningVi || ''),
                definitionEn: String(d.definitionEn || ''),
                usagePattern: String(d.usagePattern || ''),
                register: d.register ? String(d.register) : undefined,
                exampleEn: String(d.exampleEn || ''),
                exampleVi: String(d.exampleVi || ''),
              })),
          })),
          synonyms: (Array.isArray(parsed.synonyms) ? parsed.synonyms : [])
            .slice(0, 8)
            .map((s) => ({
              word: String(s.word || ''),
              nuanceVi: String(s.nuanceVi || ''),
              level: s.level ? String(s.level) : undefined,
            }))
            .filter((s) => s.word),
          antonyms: (Array.isArray(parsed.antonyms) ? parsed.antonyms : [])
            .slice(0, 6)
            .map((a) => ({
              word: String(a.word || ''),
              meaningVi: String(a.meaningVi || ''),
            }))
            .filter((a) => a.word),
          collocations: (Array.isArray(parsed.collocations)
            ? parsed.collocations
            : []
          )
            .slice(0, 8)
            .map((c) => ({
              phrase: String(c.phrase || ''),
              meaningVi: String(c.meaningVi || ''),
            }))
            .filter((c) => c.phrase),
          wordFamily: (Array.isArray(parsed.wordFamily)
            ? parsed.wordFamily
            : []
          )
            .slice(0, 8)
            .map((w) => ({
              word: String(w.word || ''),
              partOfSpeech: String(w.partOfSpeech || ''),
              meaningVi: String(w.meaningVi || ''),
            }))
            .filter((w) => w.word),
          commonMistakesVi: String(parsed.commonMistakesVi || ''),
        };
      } catch (err) {
        this.logger.warn(`Dictionary Gemini (${model}) error: ${String(err)}`);
      }
    }

    return null;
  }

  private async fetchFreeDictionary(
    word: string,
  ): Promise<Omit<DictionaryEntry, 'source' | 'curriculumMatch'> | null> {
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.trim().toLowerCase())}`,
        { signal: AbortSignal.timeout(8_000) },
      );
      if (!res.ok) return null;
      const list = (await res.json()) as FreeDictApiEntry[];
      const first = list?.[0];
      if (!first || !Array.isArray(first.meanings)) return null;

      const phonetics = (first.phonetics ?? [])
        .map((p) => p.text?.trim())
        .filter((t): t is string => Boolean(t));
      const phoneticUk = first.phonetic?.trim() || phonetics[0] || '';
      const phoneticUs = phonetics[1] || phoneticUk;

      const synSet = new Set<string>();
      const antSet = new Set<string>();

      const meanings: DictionaryMeaningGroup[] = first.meanings
        .slice(0, 4)
        .map((m) => {
          for (const s of m.synonyms ?? []) synSet.add(s);
          for (const a of m.antonyms ?? []) antSet.add(a);
          const pos = m.partOfSpeech || 'noun';
          return {
            partOfSpeech: pos,
            partOfSpeechVi: toPosVi(pos),
            definitions: (m.definitions ?? []).slice(0, 3).map((d) => {
              for (const s of d.synonyms ?? []) synSet.add(s);
              for (const a of d.antonyms ?? []) antSet.add(a);
              return {
                meaningVi: d.definition || '',
                definitionEn: d.definition || '',
                usagePattern: `Dùng như ${toPosVi(pos).toLowerCase()} (${pos}) trong câu.`,
                exampleEn: d.example || '',
                exampleVi: '',
              };
            }),
          };
        });

      return {
        word: first.word || word,
        phoneticUk,
        phoneticUs,
        cefrLevel: 'B2',
        ieltsBand: 'IELTS Vocabulary',
        summaryVi: meanings[0]?.definitions[0]?.definitionEn || '',
        meanings,
        synonyms: Array.from(synSet)
          .slice(0, 8)
          .map((w) => ({ word: w, nuanceVi: 'Từ đồng nghĩa tương đương' })),
        antonyms: Array.from(antSet)
          .slice(0, 6)
          .map((w) => ({ word: w, meaningVi: 'Từ trái nghĩa' })),
        collocations: [],
        wordFamily: [],
        commonMistakesVi: '',
      };
    } catch {
      return null;
    }
  }

  private buildFromDbVocab(
    v: {
      word: string;
      phoneticUk: string;
      phoneticUs: string | null;
      partOfSpeech: string;
      cefrTag: string | null;
      meaningVi: string;
      collocations: string | null;
      wordFamily: string | null;
      exampleEn: string | null;
      exampleVi: string | null;
    },
    curriculumMatch: DictionaryEntry['curriculumMatch'],
  ): DictionaryEntry {
    const collocations = (v.collocations || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((phrase) => ({ phrase, meaningVi: 'Cụm từ học thuật chuẩn IELTS' }));

    const wordFamily = (v.wordFamily || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => {
        const m = item.match(/^([^(]+)\(([^)]+)\)$/);
        return {
          word: (m ? m[1] : item).trim(),
          partOfSpeech: (m ? m[2] : '').trim(),
          meaningVi: '',
        };
      });

    return {
      word: v.word,
      phoneticUk: v.phoneticUk,
      phoneticUs: v.phoneticUs || v.phoneticUk,
      cefrLevel: v.cefrTag || 'B2',
      ieltsBand: 'ELlearn IELTS',
      summaryVi: v.meaningVi,
      meanings: [
        {
          partOfSpeech: v.partOfSpeech,
          partOfSpeechVi: toPosVi(v.partOfSpeech),
          definitions: [
            {
              meaningVi: v.meaningVi,
              definitionEn: '',
              usagePattern: v.collocations
                ? `Thường dùng trong cụm: ${v.collocations}`
                : `Dùng như ${toPosVi(v.partOfSpeech).toLowerCase()} trong ngữ cảnh IELTS.`,
              exampleEn: v.exampleEn || '',
              exampleVi: v.exampleVi || '',
            },
          ],
        },
      ],
      synonyms: [],
      antonyms: [],
      collocations,
      wordFamily,
      commonMistakesVi: '',
      source: 'curriculum-db',
      curriculumMatch,
    };
  }
}
