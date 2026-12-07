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
  AssignIncidentTechnicianDto,
  CreateIncidentDto,
  ListIncidentsDto,
  UpdateIncidentStatusDto,
} from './incidents.dto.js';
import { IncidentsService } from './incidents.service.js';

@Controller('api/incidents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  // Renvoie les incidents correspondant aux critères de recherche.
  @Get()
  list(@Query() query: ListIncidentsDto) {
    return this.incidentsService.list(query);
  }

  // Fournit les références disponibles pour filtrer les incidents.
  @Get('filters')
  getFilters() {
    return this.incidentsService.getFilters();
  }

  // Renvoie les compteurs d’incidents par statut et priorité.
  @Get('summary')
  getSummary() {
    return this.incidentsService.getSummary();
  }

  // Charge la fiche, l’historique et les relations d’un incident.
  @Get(':id')
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.incidentsService.getById(id);
  }

  // Déclare un incident avec l’utilisateur connecté comme déclarant.
  @Post()
  create(
    @Body() body: CreateIncidentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.incidentsService.create(body, user);
  }

  // Applique une transition de statut autorisée pour le rôle courant.
  @Patch(':id/status')
  @Roles('ADMIN', 'TECHNICIEN')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateIncidentStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.incidentsService.updateStatus(id, body, user);
  }

  // Attribue ou réattribue un technicien à l’incident.
  @Patch(':id/technician')
  @Roles('ADMIN')
  assignTechnician(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: AssignIncidentTechnicianDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.incidentsService.assignTechnician(id, body, user);
  }
}
