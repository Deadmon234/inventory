import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ReportFiltersDto } from './reports.dto.js';
import { ReportsService } from './reports.service.js';

@Controller('api/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('filters')
  getFilters() {
    return this.reportsService.getFilters();
  }

  @Get()
  get(@Query() filters: ReportFiltersDto) {
    return this.reportsService.get(filters);
  }
}
