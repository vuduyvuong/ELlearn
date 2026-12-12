import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PlanTier, Role, SubscriptionStatus } from '@prisma/client';
import { z } from 'zod';
import { CacheService } from '../../common/cache/cache.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PrismaService } from '../../prisma/prisma.service';
import type { DictionaryEntry } from '../search/dictionary.service';

const promoteDictSchema = z.object({
  level: z
    .enum(['FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8'])
    .default('BAND_6'),
});

const updateUserRoleSchema = z.object({
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
  plan: z.enum(['FREE', 'PRO']).optional(),
});

const createVocabSchema = z.object({
  word: z.string().trim().min(1).max(120),
  phoneticUk: z.string().trim().min(1).max(120),
  phoneticUs: z.string().trim().max(120).optional(),
  partOfSpeech: z.string().trim().max(40).default('noun'),
  meaningVi: z.string().trim().min(1).max(300),
  collocations: z.string().trim().max(300).optional(),
  exampleEn: z.string().trim().max(500).optional(),
  exampleVi: z.string().trim().max(500).optional(),
  level: z.enum(['FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8']),
  lessonId: z.string().optional(),
});

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  @Get('stats')
  async stats() {
    const [
      users,
      lessons,
      vocabulary,
      grammar,
      phonics,
      roots,
      phrasals,
      readings,
      tests,
      orders,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.lesson.count(),
      this.prisma.vocabulary.count(),
      this.prisma.grammar.count(),
      this.prisma.phonicsSymbol.count(),
      this.prisma.wordRoot.count(),
      this.prisma.phrasalVerb.count(),
      this.prisma.readingPassage.count(),
      this.prisma.test.count(),
      this.prisma.subscriptionOrder.count(),
    ]);
    return {
      users,
      lessons,
      vocabulary,
      grammar,
      phonics,
      roots,
      phrasals,
      readings,
      tests,
      orders,
    };
  }

  @Get('users')
  listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        plan: true,
        ieltsLevel: true,
        streakDays: true,
        createdAt: true,
      },
    });
  }

  @Patch('users/:id')
  updateUser(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserRoleSchema))
    dto: z.infer<typeof updateUserRoleSchema>,
  ) {
    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.plan ? { plan: dto.plan } : {}),
      },
      select: { id: true, email: true, role: true, plan: true },
    });
  }

  @Get('lessons')
  listLessons() {
    return this.prisma.lesson.findMany({
      orderBy: { order: 'asc' },
      include: {
        course: { select: { title: true, level: true } },
        _count: { select: { vocabulary: true, grammar: true } },
      },
    });
  }

  @Get('vocabulary')
  listVocab(@Query('q') q?: string) {
    const trimmed = q?.trim();
    return this.prisma.vocabulary.findMany({
      where: trimmed
        ? {
            OR: [
              { word: { contains: trimmed, mode: 'insensitive' } },
              { meaningVi: { contains: trimmed, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 120,
      include: { lesson: { select: { title: true, slug: true } } },
    });
  }

  @Get('dictionary-cache')
  async listDictionaryCache(@Query('q') q?: string) {
    const trimmed = q?.trim();
    const [items, totalCached, agg] = await Promise.all([
      this.prisma.dictionaryCache.findMany({
        where: trimmed
          ? {
              OR: [
                { word: { contains: trimmed, mode: 'insensitive' } },
                { summaryVi: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : undefined,
        orderBy: [{ lookupCount: 'desc' }, { lastLookupAt: 'desc' }],
        take: 100,
        select: {
          id: true,
          wordKey: true,
          word: true,
          phoneticUk: true,
          partOfSpeech: true,
          summaryVi: true,
          cefrLevel: true,
          source: true,
          lookupCount: true,
          lastLookupAt: true,
        },
      }),
      this.prisma.dictionaryCache.count(),
      this.prisma.dictionaryCache.aggregate({ _sum: { lookupCount: true } }),
    ]);

    return {
      summary: {
        totalCached,
        totalLookups: agg._sum.lookupCount ?? 0,
      },
      items,
    };
  }

  @Post('dictionary-cache/:id/promote')
  async promoteDictionaryCache(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(promoteDictSchema))
    dto: z.infer<typeof promoteDictSchema>,
  ) {
    const cached = await this.prisma.dictionaryCache.findUnique({
      where: { id },
    });
    if (!cached) {
      throw new NotFoundException('Không tìm thấy từ trong bộ nhớ đệm từ điển');
    }

    const entry = cached.entryJson as unknown as DictionaryEntry;
    const firstDef = entry?.meanings?.[0]?.definitions?.[0];
    const collocations = (entry?.collocations ?? [])
      .slice(0, 4)
      .map((c) => c.phrase)
      .join(', ');
    const wordFamily = (entry?.wordFamily ?? [])
      .slice(0, 4)
      .map((w) => (w.partOfSpeech ? `${w.word} (${w.partOfSpeech})` : w.word))
      .join(', ');

    return this.prisma.vocabulary.create({
      data: {
        word: entry?.word || cached.word,
        phoneticUk: entry?.phoneticUk || cached.phoneticUk || '/.../',
        phoneticUs: entry?.phoneticUs || entry?.phoneticUk || cached.phoneticUk,
        partOfSpeech:
          entry?.meanings?.[0]?.partOfSpeech || cached.partOfSpeech || 'noun',
        cefrTag: entry?.cefrLevel || cached.cefrLevel || 'B2',
        meaningVi:
          entry?.summaryVi || firstDef?.meaningVi || cached.summaryVi || '',
        collocations: collocations || null,
        wordFamily: wordFamily || null,
        exampleEn: firstDef?.exampleEn || null,
        exampleVi: firstDef?.exampleVi || null,
        level: dto.level,
      },
    });
  }

  @Delete('dictionary-cache/:id')
  async deleteDictionaryCache(@Param('id') id: string) {
    const existing = await this.prisma.dictionaryCache.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy từ trong bộ nhớ đệm');
    }
    await this.prisma.dictionaryCache.delete({ where: { id } });
    this.cache.del(`dict:v1:${existing.wordKey}`);
    return { deleted: true, id };
  }

  @Post('vocabulary')
  createVocab(
    @Body(new ZodValidationPipe(createVocabSchema))
    dto: z.infer<typeof createVocabSchema>,
  ) {
    return this.prisma.vocabulary.create({
      data: {
        word: dto.word,
        phoneticUk: dto.phoneticUk,
        phoneticUs: dto.phoneticUs ?? dto.phoneticUk,
        partOfSpeech: dto.partOfSpeech,
        meaningVi: dto.meaningVi,
        collocations: dto.collocations ?? null,
        exampleEn: dto.exampleEn ?? null,
        exampleVi: dto.exampleVi ?? null,
        level: dto.level,
        lessonId: dto.lessonId ?? null,
      },
    });
  }

  @Delete('vocabulary/:id')
  deleteVocab(@Param('id') id: string) {
    return this.prisma.vocabulary.delete({ where: { id } });
  }

  @Get('orders')
  listOrders() {
    return this.prisma.subscriptionOrder.findMany({
      orderBy: { createdAt: 'desc' },
      take: 80,
      include: {
        user: { select: { id: true, email: true, name: true, plan: true } },
      },
    });
  }

  @Post('orders/:id/approve')
  async approveOrder(@Param('id') id: string) {
    const order = await this.prisma.subscriptionOrder.update({
      where: { id },
      data: { status: SubscriptionStatus.ACTIVE, paidAt: new Date() },
    });
    await this.prisma.user.update({
      where: { id: order.userId },
      data: { plan: PlanTier.PRO },
    });
    return order;
  }
}
