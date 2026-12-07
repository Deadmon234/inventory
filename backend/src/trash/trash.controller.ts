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

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.trashService.list(user);
  }

  @Delete(':type/:id')
  moveToTrash(
    @Param('type') type: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.trashService.moveToTrash(type, id, user);
  }

  @Patch(':type/:id/restore')
  restore(
    @Param('type') type: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.trashService.restore(type, id, user);
  }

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
