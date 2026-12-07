import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { TrashController } from './trash.controller.js';
import { TrashService } from './trash.service.js';

// Enregistre les routes de corbeille et leurs dépendances de sécurité.
@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [TrashController],
  providers: [TrashService],
})
export class TrashModule {}
