import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
