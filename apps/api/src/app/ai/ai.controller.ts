import { Body, Controller, Headers, Post } from '@nestjs/common';

import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  chat(
    @Body() body: { message: string },
    @Headers('x-correlation-id') correlationId?: string,
  ) {
    return this.aiService.chat(body.message, correlationId ?? 'none');
  }
}