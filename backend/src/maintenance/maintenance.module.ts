import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EquipmentsModule } from '../equipments/equipments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { MaintenanceController } from './maintenance.controller.js';
import { MaintenanceService } from './maintenance.service.js';

// Enregistre la planification, le suivi et les règles de maintenance.
@Module({
  imports: [AuthModule, EquipmentsModule, NotificationsModule],
  controllers: [MaintenanceController],
  providers: [MaintenanceService],
})
export class MaintenanceModule {}
