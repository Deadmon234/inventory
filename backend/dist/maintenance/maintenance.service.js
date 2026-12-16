var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MAINTENANCE_STATUSES } from './maintenance.dto.js';
const ALLOWED_TRANSITIONS = {
    PLANNED: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
};
const MAINTENANCE_SELECT = {
    id: true,
    reference: true,
    equipmentId: true,
    incidentId: true,
    technicianId: true,
    plannedAt: true,
    startedAt: true,
    endedAt: true,
    cancelledAt: true,
    interventionType: true,
    diagnosis: true,
    actions: true,
    replacedParts: true,
    repairCost: true,
    result: true,
    status: true,
    comment: true,
    createdAt: true,
    equipment: {
        select: { id: true, code: true, name: true, brand: true, model: true },
    },
    incident: { select: { id: true, reference: true, status: true } },
    technician: { select: { id: true, email: true } },
};
function isMaintenanceStatus(value) {
    return MAINTENANCE_STATUSES.some((status) => status === value);
}
function maintenanceReference() {
    return `MAI-${new Date().getFullYear()}-${randomUUID()
        .replace(/-/g, '')
        .slice(0, 8)
        .toUpperCase()}`;
}
let MaintenanceService = class MaintenanceService {
    prisma;
    equipmentStatus;
    notifications;
    constructor(prisma, equipmentStatus, notifications) {
        this.prisma = prisma;
        this.equipmentStatus = equipmentStatus;
        this.notifications = notifications;
    }
    async list(query, actor) {
        const where = this.scopeWhere(actor);
        if (query.status)
            where.status = query.status;
        if (query.equipmentId)
            where.equipmentId = query.equipmentId;
        if (query.incidentId)
            where.incidentId = query.incidentId;
        if (query.technicianId && actor.role === 'ADMIN') {
            where.technicianId = query.technicianId;
        }
        const search = query.q?.trim();
        if (search) {
            where.OR = [
                { reference: { contains: search, mode: 'insensitive' } },
                { interventionType: { contains: search, mode: 'insensitive' } },
                { equipment: { code: { contains: search, mode: 'insensitive' } } },
                { equipment: { name: { contains: search, mode: 'insensitive' } } },
                { incident: { reference: { contains: search, mode: 'insensitive' } } },
                { technician: { email: { contains: search, mode: 'insensitive' } } },
            ];
        }
        const skip = (query.page - 1) * query.pageSize;
        const [items, total] = await Promise.all([
            this.prisma.maintenanceRecord.findMany({
                where,
                skip,
                take: query.pageSize,
                orderBy: [{ plannedAt: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
                select: MAINTENANCE_SELECT,
            }),
            this.prisma.maintenanceRecord.count({ where }),
        ]);
        return { items, page: query.page, pageSize: query.pageSize, total };
    }
    async getFilters(actor) {
        const [equipments, incidents, technicians] = await Promise.all([
            this.prisma.equipment.findMany({
                where: {
                    administrativeStatus: { not: 'ARCHIVED' },
                    deletedAt: null,
                },
                orderBy: { name: 'asc' },
                select: { id: true, code: true, name: true },
            }),
            this.prisma.incident.findMany({
                where: {
                    status: { not: 'CLOSED' },
                    deletedAt: null,
                    equipment: { administrativeStatus: { not: 'ARCHIVED' } },
                },
                orderBy: [{ reportedAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    reference: true,
                    equipmentId: true,
                    equipment: { select: { code: true, name: true } },
                },
            }),
            actor.role === 'ADMIN'
                ? this.prisma.user.findMany({
                    where: {
                        active: true,
                        deletedAt: null,
                        role: { name: 'TECHNICIEN' },
                    },
                    orderBy: { email: 'asc' },
                    select: { id: true, email: true },
                })
                : Promise.resolve([{ id: actor.id, email: actor.email }]),
        ]);
        return { equipments, incidents, technicians };
    }
    async getSummary(actor) {
        const scope = this.scopeWhere(actor);
        const now = new Date();
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
        const completedThisMonthWhere = {
            ...scope,
            status: 'COMPLETED',
            endedAt: { gte: monthStart, lt: nextMonthStart },
        };
        const [totalCount, plannedCount, inProgressCount, completedCount, cancelledCount, completedThisMonthCount, monthlyCost,] = await Promise.all([
            this.prisma.maintenanceRecord.count({ where: scope }),
            this.prisma.maintenanceRecord.count({
                where: { ...scope, status: 'PLANNED' },
            }),
            this.prisma.maintenanceRecord.count({
                where: { ...scope, status: 'IN_PROGRESS' },
            }),
            this.prisma.maintenanceRecord.count({
                where: { ...scope, status: 'COMPLETED' },
            }),
            this.prisma.maintenanceRecord.count({
                where: { ...scope, status: 'CANCELLED' },
            }),
            this.prisma.maintenanceRecord.count({
                where: completedThisMonthWhere,
            }),
            this.prisma.maintenanceRecord.aggregate({
                where: completedThisMonthWhere,
                _sum: { repairCost: true },
            }),
        ]);
        return {
            totalCount,
            plannedCount,
            inProgressCount,
            completedCount,
            completedThisMonthCount,
            cancelledCount,
            monthlyCost: Number(monthlyCost._sum.repairCost ?? 0),
        };
    }
    async create(dto, actor) {
        const equipment = await this.prisma.equipment.findFirst({
            where: { id: dto.equipmentId, deletedAt: null },
            select: { id: true, administrativeStatus: true },
        });
        if (!equipment) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (equipment.administrativeStatus === 'ARCHIVED') {
            throw new BadRequestException('Une intervention ne peut pas être planifiée sur un équipement archivé.');
        }
        if (dto.incidentId) {
            const incident = await this.prisma.incident.findFirst({
                where: {
                    id: dto.incidentId,
                    equipmentId: dto.equipmentId,
                    deletedAt: null,
                },
                select: { id: true },
            });
            if (!incident) {
                throw new BadRequestException('L’incident doit concerner le même équipement que l’intervention.');
            }
        }
        let technicianId;
        if (actor.role === 'TECHNICIEN') {
            if (dto.technicianId && dto.technicianId !== actor.id) {
                throw new ForbiddenException('Un technicien ne peut pas attribuer une intervention à un autre compte.');
            }
            technicianId = actor.id;
        }
        else {
            if (!dto.technicianId) {
                throw new BadRequestException('Sélectionnez le technicien responsable de l’intervention.');
            }
            await this.validateTechnician(dto.technicianId);
            technicianId = dto.technicianId;
        }
        return this.prisma.$transaction(async (transaction) => {
            const maintenance = await transaction.maintenanceRecord.create({
                data: {
                    reference: maintenanceReference(),
                    equipmentId: dto.equipmentId,
                    incidentId: dto.incidentId ?? null,
                    technicianId,
                    plannedAt: new Date(dto.plannedAt),
                    interventionType: dto.interventionType.trim(),
                    diagnosis: dto.diagnosis?.trim() || null,
                    actions: dto.actions?.trim() || null,
                    replacedParts: dto.replacedParts?.trim() || null,
                    repairCost: dto.repairCost ?? null,
                    result: dto.result?.trim() || null,
                    status: 'PLANNED',
                    comment: dto.comment?.trim() || null,
                },
                select: MAINTENANCE_SELECT,
            });
            const audit = await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'CREATED',
                    entity: 'MAINTENANCE_RECORD',
                    entityId: maintenance.id,
                    changes: {
                        status: 'PLANNED',
                        reference: maintenance.reference,
                        technicianId,
                    },
                },
            });
            await this.notifications.publish(transaction, audit.id, [technicianId], {
                title: `Maintenance planifiée · ${maintenance.reference}`,
                message: `Une intervention de maintenance « ${maintenance.interventionType} » a été planifiée pour l’équipement « ${maintenance.equipment.name} » (code : ${maintenance.equipment.code}, référence : ${maintenance.reference}).`,
                entityType: 'MAINTENANCE',
                entityId: maintenance.id,
            });
            return maintenance;
        });
    }
    async getById(id, actor) {
        const maintenance = await this.prisma.maintenanceRecord.findFirst({
            where: { id, deletedAt: null },
            select: MAINTENANCE_SELECT,
        });
        if (!maintenance) {
            throw new NotFoundException('Intervention introuvable.');
        }
        this.assertCanAccess(maintenance.technicianId, actor);
        const history = await this.prisma.auditLog.findMany({
            where: { entity: 'MAINTENANCE_RECORD', entityId: id },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: {
                id: true,
                action: true,
                changes: true,
                createdAt: true,
                user: { select: { id: true, email: true } },
            },
        });
        return { ...maintenance, history };
    }
    async update(id, dto, actor) {
        const current = await this.prisma.maintenanceRecord.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                status: true,
                technicianId: true,
                equipmentId: true,
                previousOperatingStatus: true,
                result: true,
            },
        });
        if (!current) {
            throw new NotFoundException('Intervention introuvable.');
        }
        this.assertCanAccess(current.technicianId, actor);
        if (!isMaintenanceStatus(current.status)) {
            throw new ConflictException('Le statut actuel de l’intervention est invalide.');
        }
        if (current.status === 'COMPLETED' || current.status === 'CANCELLED') {
            throw new ConflictException('Une intervention terminée ou annulée ne peut plus être modifiée.');
        }
        const data = {};
        const changes = {};
        if (dto.status && dto.status !== current.status) {
            if (!ALLOWED_TRANSITIONS[current.status].includes(dto.status)) {
                throw new BadRequestException(`Transition impossible : ${current.status} → ${dto.status}.`);
            }
            data.status = dto.status;
            changes.fromStatus = current.status;
            changes.toStatus = dto.status;
            if (dto.status === 'IN_PROGRESS')
                data.startedAt = new Date();
            if (dto.status === 'COMPLETED')
                data.endedAt = new Date();
            if (dto.status === 'CANCELLED')
                data.cancelledAt = new Date();
        }
        if (dto.plannedAt !== undefined) {
            if (current.status !== 'PLANNED') {
                throw new BadRequestException('La date prévue ne peut être modifiée que sur une intervention planifiée.');
            }
            data.plannedAt = new Date(dto.plannedAt);
            changes.plannedAt = data.plannedAt.toISOString();
        }
        if (dto.interventionType !== undefined) {
            data.interventionType = dto.interventionType.trim();
            changes.interventionType = data.interventionType;
        }
        if (dto.diagnosis !== undefined) {
            data.diagnosis = dto.diagnosis?.trim() || null;
            changes.diagnosis = data.diagnosis;
        }
        if (dto.actions !== undefined) {
            data.actions = dto.actions?.trim() || null;
            changes.actions = data.actions;
        }
        if (dto.replacedParts !== undefined) {
            data.replacedParts = dto.replacedParts?.trim() || null;
            changes.replacedParts = data.replacedParts;
        }
        if (dto.repairCost !== undefined) {
            data.repairCost = dto.repairCost;
            changes.repairCost = dto.repairCost;
        }
        if (dto.result !== undefined) {
            data.result = dto.result?.trim() || null;
            changes.result = data.result;
        }
        if (dto.comment !== undefined) {
            data.comment = dto.comment?.trim() || null;
            changes.comment = data.comment;
        }
        if (Object.keys(data).length === 0) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        return this.prisma.$transaction(async (transaction) => {
            if (dto.status === 'IN_PROGRESS') {
                const equipment = await transaction.equipment.findFirst({
                    where: { id: current.equipmentId, deletedAt: null },
                    select: { operatingStatus: true },
                });
                if (!equipment) {
                    throw new NotFoundException('Équipement introuvable.');
                }
                data.previousOperatingStatus = equipment.operatingStatus;
            }
            const updated = await transaction.maintenanceRecord.updateMany({
                where: {
                    id,
                    status: current.status,
                    technicianId: current.technicianId,
                    deletedAt: null,
                },
                data,
            });
            if (updated.count !== 1) {
                throw new ConflictException('L’intervention a été modifiée par une autre requête. Rechargez la fiche.');
            }
            const maintenance = await transaction.maintenanceRecord.findFirst({
                where: { id, deletedAt: null },
                select: MAINTENANCE_SELECT,
            });
            if (!maintenance) {
                throw new NotFoundException('Intervention introuvable.');
            }
            const audit = await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: changes.toStatus ? 'STATUS_CHANGED' : 'UPDATED',
                    entity: 'MAINTENANCE_RECORD',
                    entityId: id,
                    changes,
                },
            });
            if (changes.toStatus) {
                await this.notifications.publish(transaction, audit.id, [maintenance.technicianId], {
                    title: `Maintenance ${maintenance.reference} · ${maintenance.status}`,
                    message: `Le statut de l’intervention « ${maintenance.reference} » est passé à « ${maintenance.status} » pour l’équipement « ${maintenance.equipment.name} » (code : ${maintenance.equipment.code}).`,
                    entityType: 'MAINTENANCE',
                    entityId: maintenance.id,
                });
            }
            if (dto.status === 'IN_PROGRESS') {
                await this.equipmentStatus.synchronize(transaction, maintenance.equipmentId, actor.id, `MAINTENANCE_${dto.status}`, 'MAINTENANCE');
            }
            else if (dto.status === 'COMPLETED') {
                await this.equipmentStatus.synchronize(transaction, maintenance.equipmentId, actor.id, `MAINTENANCE_${dto.status}`, maintenance.result?.toUpperCase() === 'REPAIRED'
                    ? 'FUNCTIONAL'
                    : 'DEFECTIVE');
            }
            else if (dto.status === 'CANCELLED' &&
                current.status === 'IN_PROGRESS') {
                const previousStatus = current.previousOperatingStatus;
                await this.equipmentStatus.synchronize(transaction, maintenance.equipmentId, actor.id, `MAINTENANCE_${dto.status}`, previousStatus === 'DEFECTIVE' ||
                    previousStatus === 'OUT_OF_SERVICE'
                    ? previousStatus
                    : 'FUNCTIONAL');
            }
            return maintenance;
        });
    }
    async assignTechnician(id, dto, actor) {
        const current = await this.prisma.maintenanceRecord.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                status: true,
                technicianId: true,
                reference: true,
                equipmentId: true,
                interventionType: true,
                equipment: { select: { code: true } },
            },
        });
        if (!current) {
            throw new NotFoundException('Intervention introuvable.');
        }
        if (actor.role !== 'ADMIN') {
            throw new ForbiddenException('Seul un administrateur peut réattribuer une intervention.');
        }
        if (current.status === 'COMPLETED' || current.status === 'CANCELLED') {
            throw new ConflictException('Le technicien ne peut plus être modifié après la clôture de l’intervention.');
        }
        if (current.technicianId === dto.technicianId) {
            throw new BadRequestException('Ce technicien est déjà responsable de l’intervention.');
        }
        await this.validateTechnician(dto.technicianId);
        return this.prisma.$transaction(async (transaction) => {
            const updated = await transaction.maintenanceRecord.updateMany({
                where: {
                    id,
                    status: current.status,
                    technicianId: current.technicianId,
                    deletedAt: null,
                },
                data: { technicianId: dto.technicianId },
            });
            if (updated.count !== 1) {
                throw new ConflictException('L’intervention a été modifiée par une autre requête. Rechargez la fiche.');
            }
            const maintenance = await transaction.maintenanceRecord.findFirst({
                where: { id, deletedAt: null },
                select: MAINTENANCE_SELECT,
            });
            if (!maintenance) {
                throw new NotFoundException('Intervention introuvable.');
            }
            const audit = await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'TECHNICIAN_ASSIGNED',
                    entity: 'MAINTENANCE_RECORD',
                    entityId: id,
                    changes: {
                        fromTechnicianId: current.technicianId,
                        toTechnicianId: dto.technicianId,
                    },
                },
            });
            await this.notifications.publish(transaction, audit.id, [dto.technicianId], {
                title: `Maintenance assignée · ${maintenance.reference}`,
                message: `Le technicien responsable de l’intervention « ${maintenance.reference} » (${maintenance.interventionType}) a été modifié pour l’équipement « ${maintenance.equipment.name} » (code : ${maintenance.equipment.code}).`,
                entityType: 'MAINTENANCE',
                entityId: maintenance.id,
            });
            return maintenance;
        });
    }
    scopeWhere(actor) {
        return {
            deletedAt: null,
            ...(actor.role === 'ADMIN' ? {} : { technicianId: actor.id }),
        };
    }
    assertCanAccess(technicianId, actor) {
        if (actor.role !== 'ADMIN' && technicianId !== actor.id) {
            throw new ForbiddenException('Seul le technicien responsable peut consulter ou modifier cette intervention.');
        }
    }
    async validateTechnician(technicianId) {
        const technician = await this.prisma.user.findFirst({
            where: {
                id: technicianId,
                active: true,
                deletedAt: null,
                role: { name: 'TECHNICIEN' },
            },
            select: { id: true },
        });
        if (!technician) {
            throw new BadRequestException('Le compte sélectionné n’est pas un technicien actif.');
        }
    }
};
MaintenanceService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EquipmentStatusService,
        NotificationsService])
], MaintenanceService);
export { MaintenanceService };
//# sourceMappingURL=maintenance.service.js.map