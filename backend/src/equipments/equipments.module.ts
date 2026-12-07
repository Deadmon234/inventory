import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EquipmentsController } from './equipments.controller.js';
import { EquipmentsService } from './equipments.service.js';
import { EquipmentStatusService } from './equipment-status.service.js';

// Enregistre l’inventaire et le service partagé de synchronisation des états.
@Module({
  imports: [AuthModule],
  controllers: [EquipmentsController],
  providers: [EquipmentsService, EquipmentStatusService],
  exports: [EquipmentStatusService],
})
export class EquipmentsModule {}
