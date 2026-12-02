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

  @Get()
  list(
    @Query() query: ListMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.list(query, user);
  }

  @Get('filters')
  getFilters(@CurrentUser() user: AuthenticatedUser) {
    return this.maintenanceService.getFilters(user);
  }

  @Get('summary')
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.maintenanceService.getSummary(user);
  }

  @Get(':id')
  getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.getById(id, user);
  }

  @Post()
  create(
    @Body() body: CreateMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.create(body, user);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateMaintenanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.maintenanceService.update(id, body, user);
  }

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
