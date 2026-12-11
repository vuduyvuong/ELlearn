import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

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

    const [vocabulary, grammar, phonics, wordRoots, phrasalVerbs, lessons] =
      await Promise.all([
        this.prisma.vocabulary.findMany({
          where: {
            OR: [
              { word: { contains: q, mode: 'insensitive' } },
              { meaningVi: { contains: q, mode: 'insensitive' } },
              { collocations: { contains: q, mode: 'insensitive' } },
              { wordFamily: { contains: q, mode: 'insensitive' } },
            ],
          },
          take: 15,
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
              { symbol: { contains: q, mode: 'insensitive' } },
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
  }
}
