import { Controller, Get, Query } from '@nestjs/common';
import { DictionaryService } from './dictionary.service';
import { SearchService } from './search.service';

@Controller('search')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly dictionaryService: DictionaryService,
  ) {}

  @Get()
  search(@Query('q') q = '') {
    return this.searchService.searchAll(q);
  }

  @Get('dictionary')
  dictionary(@Query('word') word = '') {
    return this.dictionaryService.lookup(word);
  }
}
