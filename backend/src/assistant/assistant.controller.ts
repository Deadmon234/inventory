import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AssistantChatDto } from './assistant.dto.js';
import { AssistantService } from './assistant.service.js';

@Controller('api/assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('chat')
  chat(
    @Body() input: AssistantChatDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.assistantService.reply(input, user.role);
  }
}
