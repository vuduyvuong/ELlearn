import { Controller, Get, Query } from '@nestjs/common';
import { IeltsLevel, PhonicsCategory } from '@prisma/client';
import { PhonicsService } from './phonics.service';

@Controller('phonics')
export class PhonicsController {
  constructor(private readonly phonicsService: PhonicsService) {}

  @Get('overview')
  overview() {
    return this.phonicsService.getOverviewStats();
  }

  @Get('ipa')
  listIpa(
    @Query('category') category?: PhonicsCategory,
    @Query('level') level?: IeltsLevel,
    @Query('q') q?: string,
  ) {
    const validCat =
      category && Object.values(PhonicsCategory).includes(category)
        ? category
        : undefined;
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.phonicsService.listIpa({
      category: validCat,
      level: validLevel,
      q,
    });
  }

  @Get('roots')
  listRoots(@Query('level') level?: IeltsLevel, @Query('q') q?: string) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.phonicsService.listWordRoots({ level: validLevel, q });
  }

  @Get('phrasal-verbs')
  listPhrasalVerbs(
    @Query('level') level?: IeltsLevel,
    @Query('topic') topic?: string,
    @Query('q') q?: string,
  ) {
    const validLevel =
      level && Object.values(IeltsLevel).includes(level) ? level : undefined;
    return this.phonicsService.listPhrasalVerbs({
      level: validLevel,
      topic,
      q,
    });
  }
}
