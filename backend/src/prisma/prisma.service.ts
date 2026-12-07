import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  // Ouvre la connexion à PostgreSQL au démarrage de l’application.
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  // Ferme proprement la connexion lors de l’arrêt de NestJS.
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
