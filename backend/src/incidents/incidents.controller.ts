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

  @Get()
  list(@Query() query: ListIncidentsDto) {
    return this.incidentsService.list(query);
  }

  @Get('filters')
  getFilters() {
    return this.incidentsService.getFilters();
  }

  @Get('summary')
  getSummary() {
    return this.incidentsService.getSummary();
  }

  @Get(':id')
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.incidentsService.getById(id);
  }

  @Post()
  create(
    @Body() body: CreateIncidentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.incidentsService.create(body, user);
  }

  @Patch(':id/status')
  @Roles('ADMIN', 'TECHNICIEN')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateIncidentStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.incidentsService.updateStatus(id, body, user);
  }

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
