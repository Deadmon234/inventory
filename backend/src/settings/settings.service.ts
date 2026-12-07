import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateSettingsDto } from './settings.dto.js';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  // Lit l’unique ligne contenant les paramètres globaux de la plateforme.
  get() {
    return this.prisma.appSetting.findUniqueOrThrow({ where: { id: 1 } });
  }

  // Met à jour uniquement les options transmises par l’administrateur.
  update(dto: UpdateSettingsDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Aucune modification à enregistrer.');
    }
    return this.prisma.appSetting.update({
      where: { id: 1 },
      data: dto,
    });
  }
}
