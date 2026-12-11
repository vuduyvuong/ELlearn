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
import { checkTranslationSchema, submitReadingSchema } from './reading.dto';
import type { CheckTranslationDto, SubmitReadingDto } from './reading.dto';
import { ReadingService } from './reading.service';

@Controller('reading')
export class ReadingController {
  constructor(private readonly readingService: ReadingService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get('passages')
  listPassages(
    @Query('level') level?: IeltsLevel,
    @Query('topic') topic?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.readingService.listPassages({
      level: validLevel,
      topic,
      page,
      limit,
      userId: user?.id,
    });
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('passages/:slug')
  getPassage(
    @Param('slug') slug: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.readingService.getPassageBySlug(slug, user?.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('passages/:slug/submit')
  submitPassage(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(submitReadingSchema)) dto: SubmitReadingDto,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.readingService.submitPassage(slug, dto, user?.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('translations')
  listTranslations(
    @Query('level') level?: IeltsLevel,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.readingService.listTranslationSets({
      level: validLevel,
      userId: user?.id,
    });
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('translations/:slug')
  getTranslationSet(
    @Param('slug') slug: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.readingService.getTranslationSetBySlug(slug, user?.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('translations/items/:itemId/check')
  checkTranslation(
    @Param('itemId') itemId: string,
    @Body(new ZodValidationPipe(checkTranslationSchema))
    dto: CheckTranslationDto,
    @CurrentUser() user?: AuthUser | null,
  ) {
    return this.readingService.checkTranslationItem(itemId, dto, user?.id);
  }
}
