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

  // Renvoie les catégories, départements, emplacements et profils employés.
  @Get()
  list() {
    return this.referencesService.list();
  }

  // Crée une catégorie de matériel.
  @Post('categories')
  createCategory(@Body() body: CreateCategoryDto) {
    return this.referencesService.createCategory(body);
  }

  // Crée un département organisationnel.
  @Post('departments')
  createDepartment(@Body() body: CreateDepartmentDto) {
    return this.referencesService.createDepartment(body);
  }

  // Crée un emplacement, éventuellement rattaché à un parent.
  @Post('locations')
  createLocation(@Body() body: CreateLocationDto) {
    return this.referencesService.createLocation(body);
  }

  // Crée un profil d’employé ou de stagiaire.
  @Post('employees')
  createEmployee(@Body() body: CreateEmployeeDto) {
    return this.referencesService.createEmployee(body);
  }

  // Modifie les informations d’une catégorie existante.
  @Patch('categories/:id')
  updateCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateCategoryDto,
  ) {
    return this.referencesService.updateCategory(id, body);
  }

  // Modifie les informations d’un département existant.
  @Patch('departments/:id')
  updateDepartment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateDepartmentDto,
  ) {
    return this.referencesService.updateDepartment(id, body);
  }

  // Modifie les informations ou le rattachement d’un emplacement.
  @Patch('locations/:id')
  updateLocation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateLocationDto,
  ) {
    return this.referencesService.updateLocation(id, body);
  }

  // Modifie les informations d’un employé ou stagiaire.
  @Patch('employees/:id')
  updateEmployee(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateEmployeeDto,
  ) {
    return this.referencesService.updateEmployee(id, body);
  }

  // Active ou désactive une catégorie sans effacer son historique.
  @Patch('categories/:id/active')
  setCategoryActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setCategoryActive(id, body.active);
  }

  // Active ou désactive un département sans effacer son historique.
  @Patch('departments/:id/active')
  setDepartmentActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setDepartmentActive(id, body.active);
  }

  // Active ou désactive un emplacement sans effacer son historique.
  @Patch('locations/:id/active')
  setLocationActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setLocationActive(id, body.active);
  }

  // Active ou désactive un employé ou stagiaire sans effacer son historique.
  @Patch('employees/:id/active')
  setEmployeeActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SetReferenceActiveDto,
  ) {
    return this.referencesService.setEmployeeActive(id, body.active);
  }
}
