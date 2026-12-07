import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AssignmentsService } from './assignments.service.js';
import {
  CreateAssignmentDto,
  ListAssignmentsDto,
  ReturnAssignmentDto,
} from './assignments.dto.js';

@Controller('api/assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  // Renvoie les affectations filtrées et paginées pour les rôles autorisés.
  @Get()
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  list(@Query() query: ListAssignmentsDto) {
    return this.assignmentsService.list(query);
  }

  // Fournit les choix actifs nécessaires au formulaire d’affectation.
  @Get('filters')
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  getFilters() {
    return this.assignmentsService.getFilters();
  }

  // Renvoie les compteurs synthétiques des affectations.
  @Get('summary')
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  getSummary() {
    return this.assignmentsService.getSummary();
  }

  // Crée une affectation en associant son auteur au compte courant.
  @Post()
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  create(
    @Body() body: CreateAssignmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.assignmentsService.create(body, user.id);
  }

  // Enregistre la restitution d’une affectation existante.
  @Post(':id/return')
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  @HttpCode(HttpStatus.OK)
  returnAssignment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReturnAssignmentDto,
  ) {
    return this.assignmentsService.returnAssignment(id, body);
  }
}
