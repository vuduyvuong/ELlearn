import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { IeltsLevel } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { VocabularyService } from './vocabulary.service';

@Controller('vocabulary')
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  list(
    @Query('level') level?: IeltsLevel,
    @Query('lessonId') lessonId?: string,
    @Query('pos') pos?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.vocabularyService.list({
      level: validLevel,
      lessonId,
      pos,
      q,
      page,
      limit,
      user,
    });
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('filters')
  filters(
    @Query('level') level?: IeltsLevel,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.vocabularyService.getLessonFilters(validLevel, user);
  }
}
