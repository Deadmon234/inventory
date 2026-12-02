import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import {
  CreateCategoryDto,
  CreateDepartmentDto,
  CreateEmployeeDto,
  CreateLocationDto,
  SetReferenceActiveDto,
  UpdateCategoryDto,
  UpdateDepartmentDto,
  UpdateEmployeeDto,
  UpdateLocationDto,
} from './references.dto.js';
import { ReferencesService } from './references.service.js';

@Controller('api/references')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class ReferencesController {
  constructor(private readonly referencesService: ReferencesService) {}

  @Get()
  list() {
    return this.referencesService.list();
  }

  @Post('categories')
  createCategory(@Body() body: CreateCategoryDto) {
    return this.referencesService.createCategory(body);
  }

  @Post('departments')
  createDepartment(@Body() body: CreateDepartmentDto) {
    return this.referencesService.createDepartment(body);
  }

  @Post('locations')
  createLocation(@Body() body: CreateLocationDto) {
    return this.referencesService.createLocation(body);
  }

  @Post('employees')
  createEmployee(@Body() body: CreateEmployeeDto) {
    return this.referencesService.createEmployee(body);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateCategoryDto,
  ) {
    return this.referencesService.updateCategory(id, body);
  }

  @Patch('departments/:id')
  updateDepartment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateDepartmentDto,
  ) {
    return this.referencesService.updateDepartment(id, body);
  }

  @Patch('locations/:id')
  updateLocation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateLocationDto,
  ) {
    return this.referencesService.updateLocation(id, body);
  }

  @Patch('employees/:id')
  updateEmployee(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEmployeeDto,
  ) {
    return this.referencesService.updateEmployee(id, body);
  }

  @Patch('categories/:id/active')
  setCategoryActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setCategoryActive(id, body.active);
  }

  @Patch('departments/:id/active')
  setDepartmentActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setDepartmentActive(id, body.active);
  }

  @Patch('locations/:id/active')
  setLocationActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setLocationActive(id, body.active);
  }

  @Patch('employees/:id/active')
  setEmployeeActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setEmployeeActive(id, body.active);
  }
}
