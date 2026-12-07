import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { TrashService } from './trash.service.js';

@Controller('api/trash')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TrashController {
  constructor(private readonly trashService: TrashService) {}

  // Retourne les types et les éléments accessibles selon le rôle connecté.
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.trashService.list(user);
  }

  // Masque l’élément des listes actives sans le supprimer de la base.
  @Delete(':type/:id')
  moveToTrash(
    @Param('type') type: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.trashService.moveToTrash(type, id, user);
  }

  // Restaure un élément si le rôle de l’utilisateur autorise sa gestion.
  @Patch(':type/:id/restore')
  restore(
    @Param('type') type: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.trashService.restore(type, id, user);
  }

  // La suppression physique est réservée aux administrateurs.
  @Delete(':type/:id/permanent')
  @Roles('ADMIN')
  permanentlyDelete(
    @Param('type') type: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.trashService.permanentlyDelete(type, id, user);
  }
}
