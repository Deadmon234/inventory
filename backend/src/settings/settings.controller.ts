import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UpdateSettingsDto } from './settings.dto.js';
import { SettingsService } from './settings.service.js';

@Controller('api/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // Renvoie les paramètres globaux de la plateforme.
  @Get()
  get() {
    return this.settingsService.get();
  }

  // Met à jour les paramètres globaux validés par le DTO.
  @Patch()
  update(@Body() body: UpdateSettingsDto) {
    return this.settingsService.update(body);
  }
}
