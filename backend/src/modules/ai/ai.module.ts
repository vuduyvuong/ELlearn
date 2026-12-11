import { Module } from '@nestjs/common';
import { AiQuotaService } from './ai-quota.service';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [AiService, AiQuotaService],
  exports: [AiService],
})
export class AiModule {}
