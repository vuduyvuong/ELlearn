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
import { OptionalJwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { checkExerciseSchema, GrammarService } from './grammar.service';
import type { CheckExerciseDto } from './grammar.service';

@Controller('grammar')
export class GrammarController {
  constructor(private readonly grammarService: GrammarService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  list(
    @Query('level') level?: IeltsLevel,
    @Query('lessonId') lessonId?: string,
    @Query('difficulty') difficulty?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.grammarService.list({
      level: validLevel,
      lessonId,
      difficulty,
      q,
      page,
      limit,
      user,
    });
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('exercises')
  exercises(
    @Query('level') level?: IeltsLevel,
    @Query('grammarId') grammarId?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.grammarService.listExercises({
      level: validLevel,
      grammarId,
      limit,
      user,
    });
  }

  @Post('exercises/:id/check')
  checkExercise(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(checkExerciseSchema)) dto: CheckExerciseDto,
  ) {
    return this.grammarService.checkExercise(id, dto);
  }
}
