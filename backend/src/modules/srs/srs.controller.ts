import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { IeltsLevel } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  bulkAddLessonSchema,
  reviewCardSchema,
  SrsService,
} from './srs.service';
import type { BulkAddLessonDto, ReviewCardDto } from './srs.service';

@UseGuards(JwtAuthGuard)
@Controller('srs')
export class SrsController {
  constructor(private readonly srsService: SrsService) {}

  @Get('due')
  due(
    @CurrentUser() user: AuthUser,
    @Query('level') level?: IeltsLevel,
    @Query('limit') limit?: string,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.srsService.getDueCards(
      user.id,
      validLevel,
      Number(limit) || 30,
    );
  }

  @Get('stats')
  stats(@CurrentUser() user: AuthUser) {
    return this.srsService.getStats(user.id);
  }

  @Post('review')
  review(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(reviewCardSchema)) dto: ReviewCardDto,
  ) {
    return this.srsService.reviewCard(user.id, dto);
  }

  @Post('add-lesson')
  addLesson(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(bulkAddLessonSchema)) dto: BulkAddLessonDto,
  ) {
    return this.srsService.addLessonVocabToSrs(user.id, dto.lessonId);
  }
}
