import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IeltsLevel, TestType } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { hasProAccess } from '../../common/utils/access';
import {
  answerAdaptiveSchema,
  startAdaptiveSchema,
  submitAttemptSchema,
  TestsService,
} from './tests.service';
import type {
  AnswerAdaptiveDto,
  StartAdaptiveDto,
  SubmitAttemptDto,
} from './tests.service';

@Controller('tests')
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @Get()
  list(@Query('level') level?: IeltsLevel, @Query('type') type?: TestType) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    const validType =
      type && Object.values(TestType).includes(type) ? type : undefined;
    return this.testsService.listTests(validLevel, validType);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('readiness/:level')
  readiness(
    @Param('level') level: IeltsLevel,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel = Object.values(IeltsLevel).includes(level)
      ? level
      : IeltsLevel.FOUNDATION;
    return this.testsService.getReadinessByLevel(user?.id, validLevel);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('adaptive/start')
  startAdaptive(
    @Body(new ZodValidationPipe(startAdaptiveSchema)) dto: StartAdaptiveDto,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.testsService.startAdaptiveTest(
      user?.id ?? 'guest',
      dto,
      hasProAccess(user) ? 'PRO' : 'FREE',
    );
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('adaptive/answer')
  answerAdaptive(
    @Body(new ZodValidationPipe(answerAdaptiveSchema)) dto: AnswerAdaptiveDto,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.testsService.submitAdaptiveAnswer(user?.id ?? 'guest', dto);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user?: AuthUser | null) {
    return this.testsService.getTestForTaking(
      id,
      hasProAccess(user) ? 'PRO' : 'FREE',
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/attempt')
  submit(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(submitAttemptSchema)) dto: SubmitAttemptDto,
  ) {
    return this.testsService.submitAttempt(
      user.id,
      id,
      dto,
      hasProAccess(user) ? 'PRO' : 'FREE',
    );
  }
}
