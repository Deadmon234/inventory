import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { EquipmentsService } from './equipments.service.js';
import {
  CreateEquipmentDto,
  UpdateEquipmentCharacteristicsDto,
  ListEquipmentsDto,
  UpdateEquipmentDto,
} from './equipments.dto.js';

@Controller('api/equipments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EquipmentsController {
  constructor(private readonly equipmentsService: EquipmentsService) {}

  // Renvoie l’inventaire filtré et paginé.
  @Get()
  list(@Query() query: ListEquipmentsDto) {
    return this.equipmentsService.list(query);
  }

  // Fournit les références actives disponibles pour filtrer ou créer un équipement.
  @Get('filters')
  getFilters() {
    return this.equipmentsService.getFilters();
  }

  // Renvoie les indicateurs calculés à partir des équipements.
  @Get('summary')
  getSummary() {
    return this.equipmentsService.getSummary();
  }

  // Renvoie la fiche détaillée d’un équipement identifié par UUID.
  @Get(':id')
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.getById(id);
  }

  // Crée un équipement; cette opération est réservée à l’administrateur.
  @Post()
  @Roles('ADMIN')
  create(@Body() body: CreateEquipmentDto) {
    return this.equipmentsService.create(body);
  }

  // Met à jour les champs modifiables d’un équipement.
  @Patch(':id')
  @Roles('ADMIN')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEquipmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.equipmentsService.update(id, body, user.id);
  }

  // Remplace les caractéristiques libres rattachées à l’équipement.
  @Put(':id/characteristics')
  @Roles('ADMIN')
  updateCharacteristics(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEquipmentCharacteristicsDto,
  ) {
    return this.equipmentsService.updateCharacteristics(id, body);
  }

  // Archive l’équipement sans supprimer ses données historiques.
  @Post(':id/archive')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  archive(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.archive(id);
  }

  // Réactive un équipement précédemment archivé.
  @Post(':id/unarchive')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  unarchive(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.unarchive(id);
  }
}
