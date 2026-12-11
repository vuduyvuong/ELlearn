import { Injectable, Optional } from '@nestjs/common';
import { IeltsLevel, PhonicsCategory, Prisma } from '@prisma/client';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PhonicsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async listIpa(params: {
    category?: PhonicsCategory;
    level?: IeltsLevel;
    q?: string;
  }) {
    const q = params.q?.trim();
    const where: Prisma.PhonicsSymbolWhereInput = {
      ...(params.category ? { category: params.category } : {}),
      ...(params.level ? { level: params.level } : {}),
      ...(q
        ? {
            OR: [
              { symbol: { contains: q, mode: 'insensitive' } },
              { label: { contains: q, mode: 'insensitive' } },
              { articulationVi: { contains: q, mode: 'insensitive' } },
              { vietnameseTrapVi: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.phonicsSymbol.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
    });
  }

  async listWordRoots(params: { level?: IeltsLevel; q?: string }) {
    const q = params.q?.trim();
    const where: Prisma.WordRootWhereInput = {
      ...(params.level ? { level: params.level } : {}),
      ...(q
        ? {
            OR: [
              { root: { contains: q, mode: 'insensitive' } },
              { meaningVi: { contains: q, mode: 'insensitive' } },
              { meaningEn: { contains: q, mode: 'insensitive' } },
              { ieltsTipVi: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.wordRoot.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
    });
  }

  async listPhrasalVerbs(params: {
    level?: IeltsLevel;
    topic?: string;
    q?: string;
  }) {
    const q = params.q?.trim();
    const topic = params.topic?.trim();
    const where: Prisma.PhrasalVerbWhereInput = {
      ...(params.level ? { level: params.level } : {}),
      ...(topic ? { topic: { contains: topic, mode: 'insensitive' } } : {}),
      ...(q
        ? {
            OR: [
              { phrase: { contains: q, mode: 'insensitive' } },
              { meaningVi: { contains: q, mode: 'insensitive' } },
              { academicSynonym: { contains: q, mode: 'insensitive' } },
              { exampleEn: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.phrasalVerb.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getOverviewStats() {
    const load = async () => {
      const [ipaCount, rootCount, phrasalCount, topics] = await Promise.all([
        this.prisma.phonicsSymbol.count(),
        this.prisma.wordRoot.count(),
        this.prisma.phrasalVerb.count(),
        this.prisma.phrasalVerb.findMany({
          select: { topic: true },
          distinct: ['topic'],
          orderBy: { topic: 'asc' },
        }),
      ]);
      return {
        ipaCount,
        rootCount,
        phrasalCount,
        phrasalTopics: topics.map((t) => t.topic),
      };
    };
    return this.cache
      ? this.cache.getOrSet('phonics:overview', load, 300_000)
      : load();
  }
}
