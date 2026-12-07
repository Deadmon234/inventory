import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type OperatingStatus =
  | 'FUNCTIONAL'
  | 'DEFECTIVE'
  | 'MAINTENANCE'
  | 'OUT_OF_SERVICE';

@Injectable()
export class EquipmentStatusService {
  // Déduit l’état opérationnel depuis les incidents ouverts et maintenances en cours.
  async synchronize(
    transaction: Prisma.TransactionClient,
    equipmentId: string,
    actorId: string,
    reason: string,
    fallbackStatus: OperatingStatus,
  ): Promise<void> {
    const equipment = await transaction.equipment.findUnique({
      where: { id: equipmentId },
      select: { operatingStatus: true, deletedAt: true },
    });
    if (!equipment || equipment.deletedAt) {
      throw new NotFoundException('Équipement introuvable.');
    }

    const [activeMaintenance, openIncidents] = await Promise.all([
      transaction.maintenanceRecord.count({
        where: { equipmentId, status: 'IN_PROGRESS', deletedAt: null },
      }),
      transaction.incident.count({
        where: {
          equipmentId,
          status: { in: ['NEW', 'DIAGNOSIS', 'WAITING_PARTS'] },
          deletedAt: null,
        },
      }),
    ]);

    const nextStatus: OperatingStatus =
      activeMaintenance > 0
        ? 'MAINTENANCE'
        : openIncidents > 0
          ? equipment.operatingStatus === 'OUT_OF_SERVICE'
            ? 'OUT_OF_SERVICE'
            : 'DEFECTIVE'
          : fallbackStatus;
    if (equipment.operatingStatus === nextStatus) return;

    const updated = await transaction.equipment.updateMany({
      where: { id: equipmentId, operatingStatus: equipment.operatingStatus },
      data: { operatingStatus: nextStatus },
    });
    if (updated.count !== 1) {
      throw new ConflictException(
        'Le statut de l’équipement a changé simultanément. Réessayez.',
      );
    }

    await transaction.auditLog.create({
      data: {
        userId: actorId,
        action: 'OPERATING_STATUS_AUTO_CHANGED',
        entity: 'EQUIPMENT',
        entityId: equipmentId,
        changes: {
          fromStatus: equipment.operatingStatus,
          toStatus: nextStatus,
          reason,
        },
      },
    });
  }
}
