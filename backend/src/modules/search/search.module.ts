import { Module } from '@nestjs/common';
import { DictionaryService } from './dictionary.service';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
  controllers: [SearchController],
  providers: [SearchService, DictionaryService],
  exports: [SearchService, DictionaryService],
})
export class SearchModule {}
