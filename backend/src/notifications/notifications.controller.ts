import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  NotificationBulkActionDto,
  NotificationListQueryDto,
} from './notifications.dto.js';
import { NotificationsService } from './notifications.service.js';

@Controller('api/notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // Liste uniquement les notifications du compte connecté.
  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: NotificationListQueryDto,
  ) {
    return this.notificationsService.listForUser(
      user.id,
      query.view,
      query.cursor,
    );
  }

  // Applique une action groupée uniquement aux notifications du compte courant.
  @Patch('bulk')
  bulkAction(
    @Body() input: NotificationBulkActionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.notificationsService.applyBulkAction(
      user.id,
      input.action,
      input.ids,
    );
  }

  // Marque comme lues toutes les notifications du compte connecté.
  @Patch('read-all')
  markAllRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAllRead(user.id);
  }

  // Marque comme lue une notification appartenant au compte connecté.
  @Patch(':id/read')
  markRead(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.notificationsService.markRead(id, user.id);
  }
}
