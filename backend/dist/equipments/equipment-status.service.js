var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
let EquipmentStatusService = class EquipmentStatusService {
    async synchronize(transaction, equipmentId, actorId, reason, fallbackStatus) {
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
        const nextStatus = activeMaintenance > 0
            ? 'MAINTENANCE'
            : openIncidents > 0
                ? equipment.operatingStatus === 'OUT_OF_SERVICE'
                    ? 'OUT_OF_SERVICE'
                    : 'DEFECTIVE'
                : fallbackStatus;
        if (equipment.operatingStatus === nextStatus)
            return;
        const updated = await transaction.equipment.updateMany({
            where: { id: equipmentId, operatingStatus: equipment.operatingStatus },
            data: { operatingStatus: nextStatus },
        });
        if (updated.count !== 1) {
            throw new ConflictException('Le statut de l’équipement a changé simultanément. Réessayez.');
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
};
EquipmentStatusService = __decorate([
    Injectable()
], EquipmentStatusService);
export { EquipmentStatusService };
//# sourceMappingURL=equipment-status.service.js.map