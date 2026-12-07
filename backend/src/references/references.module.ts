import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EmailModule } from '../email/email.module.js';
import { ReferencesController } from './references.controller.js';
import { ReferencesService } from './references.service.js';

// Enregistre la gestion administrative des références organisationnelles.
@Module({
  imports: [AuthModule, EmailModule],
  controllers: [ReferencesController],
  providers: [ReferencesService],
})
export class ReferencesModule {}
