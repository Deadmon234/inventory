import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
// Rend le client Prisma injectable dans les modules métier.
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
