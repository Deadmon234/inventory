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
import { CreateUserDto, ListUsersDto, UpdateUserDto } from './users.dto.js';
import { UsersService } from './users.service.js';

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Renvoie les comptes avec filtres et pagination.
  @Get()
  list(@Query() query: ListUsersDto) {
    return this.usersService.list(query);
  }

  // Fournit les rôles attribuables dans l’administration des comptes.
  @Get('roles')
  listRoles() {
    return this.usersService.listRoles();
  }

  // Crée un compte et déclenche son parcours d’initialisation.
  @Post()
  create(
    @Body() body: CreateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.create(body, actor);
  }

  // Modifie le rôle ou le statut actif d’un compte.
  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.update(id, body, actor);
  }
}
