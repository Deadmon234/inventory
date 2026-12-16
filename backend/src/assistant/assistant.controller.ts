import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AssistantChatDto } from './assistant.dto.js';
import { AssistantService } from './assistant.service.js';

@Controller('api/assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('chat')
  chat(@Body() input: AssistantChatDto) {
    return this.assistantService.reply(input);
  }
}
