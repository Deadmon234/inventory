import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EquipmentsModule } from '../equipments/equipments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { IncidentsController } from './incidents.controller.js';
import { IncidentsService } from './incidents.service.js';

// Relie les routes d’incidents à leurs services et à la persistance.
@Module({
  imports: [AuthModule, EquipmentsModule, NotificationsModule],
  controllers: [IncidentsController],
  providers: [IncidentsService],
})
export class IncidentsModule {}
