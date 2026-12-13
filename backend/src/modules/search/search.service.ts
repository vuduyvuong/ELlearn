import { Injectable } from '@nestjs/common';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';

export interface WordSuggestion {
  word: string;
  phoneticUk?: string;
  partOfSpeech?: string;
  meaningVi?: string;
  inCurriculum: boolean;
}

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async suggest(rawQuery: string): Promise<WordSuggestion[]> {
    const q = rawQuery.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!q) return [];

    const cacheKey = `search:suggest:v1:${q.toLowerCase()}`;
    const cached = this.cache.get<WordSuggestion[]>(cacheKey);
    if (cached) return cached;

    const [
      prefixVocab,
      containsVocab,
      phrasals,
      dbDictCached,
      externalSuggestions,
    ] = await Promise.all([
      this.prisma.vocabulary.findMany({
        where: { word: { startsWith: q, mode: 'insensitive' } },
        select: {
          word: true,
          phoneticUk: true,
          partOfSpeech: true,
          meaningVi: true,
        },
        orderBy: { word: 'asc' },
        take: 6,
      }),
      q.length >= 2
        ? this.prisma.vocabulary.findMany({
            where: {
              OR: [
                { word: { contains: q, mode: 'insensitive' } },
                { meaningVi: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: {
              word: true,
              phoneticUk: true,
              partOfSpeech: true,
              meaningVi: true,
            },
            take: 6,
          })
        : Promise.resolve([]),
      this.prisma.phrasalVerb.findMany({
        where: {
          OR: [
            { phrase: { startsWith: q, mode: 'insensitive' } },
            ...(q.length >= 2
              ? [{ phrase: { contains: q, mode: 'insensitive' as const } }]
              : []),
          ],
        },
        select: { phrase: true, meaningVi: true },
        take: 4,
      }),
      this.prisma.dictionaryCache.findMany({
        where: {
          OR: [
            { word: { startsWith: q, mode: 'insensitive' } },
            ...(q.length >= 2
              ? [{ word: { contains: q, mode: 'insensitive' as const } }]
              : []),
          ],
        },
        select: {
          word: true,
          phoneticUk: true,
          partOfSpeech: true,
          summaryVi: true,
        },
        orderBy: { lookupCount: 'desc' },
        take: 6,
      }),
      this.fetchExternalSuggestions(q),
    ]);

    const seen = new Set<string>();
    const results: WordSuggestion[] = [];

    const pushUnique = (item: WordSuggestion) => {
      const key = item.word.trim().toLowerCase();
      if (!key || seen.has(key) || results.length >= 10) return;
      seen.add(key);
      results.push(item);
    };

    for (const v of prefixVocab) {
      pushUnique({
        word: v.word,
        phoneticUk: v.phoneticUk,
        partOfSpeech: v.partOfSpeech,
        meaningVi: v.meaningVi,
        inCurriculum: true,
      });
    }

    for (const pv of phrasals) {
      pushUnique({
        word: pv.phrase,
        partOfSpeech: 'phrasal verb',
        meaningVi: pv.meaningVi,
        inCurriculum: true,
      });
    }

    for (const v of containsVocab) {
      pushUnique({
        word: v.word,
        phoneticUk: v.phoneticUk,
        partOfSpeech: v.partOfSpeech,
        meaningVi: v.meaningVi,
        inCurriculum: true,
      });
    }

    for (const dc of dbDictCached) {
      pushUnique({
        word: dc.word,
        phoneticUk: dc.phoneticUk || undefined,
        partOfSpeech: dc.partOfSpeech || undefined,
        meaningVi: dc.summaryVi || undefined,
        inCurriculum: false,
      });
    }

    for (const word of externalSuggestions) {
      pushUnique({
        word,
        inCurriculum: false,
      });
    }

    this.cache.set(cacheKey, results, 10 * 60_000);
    return results;
  }

  private async fetchExternalSuggestions(q: string): Promise<string[]> {
    // Only query external English autocomplete for ASCII alphabetic prefixes
    if (!/^[a-zA-Z][a-zA-Z\s'-]*$/.test(q)) return [];
    try {
      const res = await fetch(
        `https://api.datamuse.com/sug?s=${encodeURIComponent(q)}&max=8`,
        { signal: AbortSignal.timeout(1200) },
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { word?: string }[];
      return data
        .map((item) => item.word?.trim() || '')
        .filter((w) => w.length > 0);
    } catch {
      return [];
    }
  }

  async searchAll(rawQuery: string) {
    const q = rawQuery.trim();
    if (!q) {
      return {
        vocabulary: [],
        grammar: [],
        phonics: [],
        wordRoots: [],
        phrasalVerbs: [],
        lessons: [],
      };
    }

    const ipaNeedle = q.replace(/^\/+|\/+$/g, '').trim() || q;
    const cacheKey = `search:all:v2:${q.toLowerCase()}`;
    return this.cache.getOrSet(
      cacheKey,
      async () => {
        const [vocabulary, grammar, phonics, wordRoots, phrasalVerbs, lessons] =
          await Promise.all([
            this.prisma.vocabulary.findMany({
              where: {
                OR: [
                  { word: { contains: q, mode: 'insensitive' } },
                  { phoneticUk: { contains: ipaNeedle, mode: 'insensitive' } },
                  { phoneticUs: { contains: ipaNeedle, mode: 'insensitive' } },
                  { meaningVi: { contains: q, mode: 'insensitive' } },
                  { collocations: { contains: q, mode: 'insensitive' } },
                  { wordFamily: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 20,
              include: {
                lesson: { select: { id: true, slug: true, title: true } },
              },
            }),
            this.prisma.grammar.findMany({
              where: {
                OR: [
                  { pattern: { contains: q, mode: 'insensitive' } },
                  { meaningVi: { contains: q, mode: 'insensitive' } },
                  { explanation: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 12,
              include: {
                lesson: { select: { id: true, slug: true, title: true } },
              },
            }),
            this.prisma.phonicsSymbol.findMany({
              where: {
                OR: [
                  { symbol: { contains: ipaNeedle, mode: 'insensitive' } },
                  { label: { contains: q, mode: 'insensitive' } },
                  { vietnameseTrapVi: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 10,
            }),
            this.prisma.wordRoot.findMany({
              where: {
                OR: [
                  { root: { contains: q, mode: 'insensitive' } },
                  { meaningVi: { contains: q, mode: 'insensitive' } },
                  { meaningEn: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 10,
            }),
            this.prisma.phrasalVerb.findMany({
              where: {
                OR: [
                  { phrase: { contains: q, mode: 'insensitive' } },
                  { meaningVi: { contains: q, mode: 'insensitive' } },
                  { academicSynonym: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 12,
            }),
            this.prisma.lesson.findMany({
              where: {
                OR: [
                  { title: { contains: q, mode: 'insensitive' } },
                  { summary: { contains: q, mode: 'insensitive' } },
                ],
              },
              take: 10,
              select: {
                id: true,
                slug: true,
                title: true,
                summary: true,
                order: true,
                course: { select: { level: true, title: true } },
              },
            }),
          ]);

        return {
          vocabulary,
          grammar,
          phonics,
          wordRoots,
          phrasalVerbs,
          lessons,
        };
      },
      5 * 60_000,
    );
  }
}
