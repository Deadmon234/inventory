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

  @Get()
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  list(@Query() query: ListAssignmentsDto) {
    return this.assignmentsService.list(query);
  }

  @Get('filters')
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  getFilters() {
    return this.assignmentsService.getFilters();
  }

  @Get('summary')
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  getSummary() {
    return this.assignmentsService.getSummary();
  }

  @Post()
  @Roles('ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT')
  create(
    @Body() body: CreateAssignmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.assignmentsService.create(body, user.id);
  }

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
