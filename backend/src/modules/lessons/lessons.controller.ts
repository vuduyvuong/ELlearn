import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IeltsLevel } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createCommentSchema } from './lessons.schemas';
import type { CreateCommentDto } from './lessons.schemas';
import { LessonsService } from './lessons.service';

@Controller()
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get('courses')
  listCourses(@Query('level') level?: IeltsLevel) {
    const valid =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.lessonsService.listCourses(valid);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('lessons/:slug')
  getLesson(
    @Param('slug') slug: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.lessonsService.getLessonBySlug(slug, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('lessons/:id/comments')
  addComment(
    @Param('id') lessonId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createCommentSchema)) dto: CreateCommentDto,
  ) {
    return this.lessonsService.addComment(lessonId, user.id, dto);
  }
}
