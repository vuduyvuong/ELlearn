import { Controller, Get, Header, Query } from '@nestjs/common';
import { DictionaryService } from './dictionary.service';
import { SearchService } from './search.service';

@Controller('search')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly dictionaryService: DictionaryService,
  ) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  search(@Query('q') q = '') {
    return this.searchService.searchAll(q);
  }

  @Get('suggest')
  @Header('Cache-Control', 'public, max-age=120, stale-while-revalidate=600')
  suggest(@Query('q') q = '') {
    return this.searchService.suggest(q);
  }

  @Get('dictionary')
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600')
  dictionary(@Query('word') word = '') {
    return this.dictionaryService.lookup(word);
  }
}
