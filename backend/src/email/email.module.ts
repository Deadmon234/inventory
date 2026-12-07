import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailOutboxService } from './email-outbox.service.js';
import { EmailService } from './email.service.js';

// Regroupe le transport SMTP et le traitement différé de la file d’e-mails.
@Module({
  imports: [ConfigModule],
  providers: [EmailService, EmailOutboxService],
  exports: [EmailOutboxService],
})
export class EmailModule {}
