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

  @Get()
  list(@Query() query: ListEquipmentsDto) {
    return this.equipmentsService.list(query);
  }

  @Get('filters')
  getFilters() {
    return this.equipmentsService.getFilters();
  }

  @Get('summary')
  getSummary() {
    return this.equipmentsService.getSummary();
  }

  @Get(':id')
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.getById(id);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() body: CreateEquipmentDto) {
    return this.equipmentsService.create(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEquipmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.equipmentsService.update(id, body, user.id);
  }

  @Put(':id/characteristics')
  @Roles('ADMIN')
  updateCharacteristics(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEquipmentCharacteristicsDto,
  ) {
    return this.equipmentsService.updateCharacteristics(id, body);
  }

  @Post(':id/archive')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  archive(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.archive(id);
  }

  @Post(':id/unarchive')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  unarchive(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.equipmentsService.unarchive(id);
  }
}
