import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailOutboxService } from './email-outbox.service.js';
import { EmailService } from './email.service.js';

@Module({
  imports: [ConfigModule],
  providers: [EmailService, EmailOutboxService],
  exports: [EmailOutboxService],
})
export class EmailModule {}
