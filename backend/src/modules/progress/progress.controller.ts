import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ProgressService,
  updateLessonProgressSchema,
} from './progress.service';
import type { UpdateLessonProgressDto } from './progress.service';

@UseGuards(JwtAuthGuard)
@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.progressService.getSummary(user.id);
  }

  @Get('daily-plan')
  dailyPlan(@CurrentUser() user: AuthUser) {
    return this.progressService.getDailyPlan(user.id);
  }

  @Patch('lessons/:lessonId')
  updateLesson(
    @CurrentUser() user: AuthUser,
    @Param('lessonId') lessonId: string,
    @Body(new ZodValidationPipe(updateLessonProgressSchema))
    dto: UpdateLessonProgressDto,
  ) {
    return this.progressService.updateLessonProgress(user.id, lessonId, dto);
  }
}
