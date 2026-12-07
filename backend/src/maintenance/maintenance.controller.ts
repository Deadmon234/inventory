import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import {
  AssignMaintenanceTechnicianDto,
  CreateMaintenanceDto,
  ListMaintenanceDto,
  UpdateMaintenanceDto,
} from './maintenance.dto.js';
import { MaintenanceService } from './maintenance.service.js';

@Controller('api/maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'TECHNICIEN')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  // Renvoie les interventions visibles par l’administrateur ou le technicien courant.
  @Get()
  list(
    @Query() query: ListMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.list(query, user);
  }

  // Fournit les équipements et techniciens proposés dans les formulaires.
  @Get('filters')
  getFilters(@CurrentUser() user: AuthenticatedUser) {
    return this.maintenanceService.getFilters(user);
  }

  // Renvoie les compteurs d’interventions visibles par l’utilisateur.
  @Get('summary')
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.maintenanceService.getSummary(user);
  }

  // Charge le détail et l’historique de l’intervention selon les droits.
  @Get(':id')
  getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.getById(id, user);
  }

  // Planifie une intervention et applique les règles liées au rôle créateur.
  @Post()
  create(
    @Body() body: CreateMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.create(body, user);
  }

  // Modifie les informations ou fait évoluer le cycle de vie de l’intervention.
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.update(id, body, user);
  }

  // Réattribue une intervention non clôturée; cette action est réservée à ADMIN.
  @Patch(':id/technician')
  @Roles('ADMIN')
  assignTechnician(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AssignMaintenanceTechnicianDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.assignTechnician(id, body, user);
  }
}
