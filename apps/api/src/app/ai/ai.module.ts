import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { PiiMaskingService } from './services/pii-masking.service';
import { GuardrailsService } from './services/guardrails.service';

@Module({
  controllers: [AiController],
  providers: [AiService, PiiMaskingService, GuardrailsService],
  exports: [AiService],
})
export class AiModule {}