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
import { Prisma } from '@prisma/client';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { INCIDENT_STATUSES } from './incidents.dto.js';
const ALLOWED_TRANSITIONS = {
    NEW: ['DIAGNOSIS'],
    DIAGNOSIS: ['WAITING_PARTS', 'RESOLVED'],
    WAITING_PARTS: ['DIAGNOSIS', 'RESOLVED'],
    RESOLVED: ['CLOSED'],
    CLOSED: [],
};
const INCIDENT_LIST_SELECT = {
    id: true,
    reference: true,
    equipmentId: true,
    reportedById: true,
    technicianId: true,
    reportedAt: true,
    problemType: true,
    description: true,
    priority: true,
    status: true,
    createdAt: true,
    updatedAt: true,
    equipment: {
        select: {
            id: true,
            code: true,
            name: true,
            brand: true,
            model: true,
        },
    },
    reportedBy: { select: { id: true, email: true } },
    technician: { select: { id: true, email: true } },
};
const INCIDENT_DETAIL_SELECT = {
    ...INCIDENT_LIST_SELECT,
    maintenance: {
        where: { deletedAt: null },
        orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
        select: {
            id: true,
            startedAt: true,
            endedAt: true,
            interventionType: true,
            result: true,
            repairCost: true,
        },
    },
};
function isIncidentStatus(value) {
    return INCIDENT_STATUSES.some((status) => status === value);
}
let IncidentsService = class IncidentsService {
    prisma;
    equipmentStatus;
    notifications;
    constructor(prisma, equipmentStatus, notifications) {
        this.prisma = prisma;
        this.equipmentStatus = equipmentStatus;
        this.notifications = notifications;
    }
    async list(query) {
        const where = { deletedAt: null };
        if (query.status)
            where.status = query.status;
        if (query.priority)
            where.priority = query.priority;
        if (query.equipmentId)
            where.equipmentId = query.equipmentId;
        const search = query.q?.trim();
        if (search) {
            where.OR = [
                { reference: { contains: search, mode: 'insensitive' } },
                { problemType: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { equipment: { code: { contains: search, mode: 'insensitive' } } },
                { equipment: { name: { contains: search, mode: 'insensitive' } } },
                { reportedBy: { email: { contains: search, mode: 'insensitive' } } },
                { technician: { email: { contains: search, mode: 'insensitive' } } },
            ];
        }
        const skip = (query.page - 1) * query.pageSize;
        const [items, total] = await Promise.all([
            this.prisma.incident.findMany({
                where,
                skip,
                take: query.pageSize,
                orderBy: [{ reportedAt: 'desc' }, { id: 'asc' }],
                select: INCIDENT_LIST_SELECT,
            }),
            this.prisma.incident.count({ where }),
        ]);
        return { items, page: query.page, pageSize: query.pageSize, total };
    }
    async getFilters() {
        const [equipments, technicians] = await Promise.all([
            this.prisma.equipment.findMany({
                where: {
                    administrativeStatus: { not: 'ARCHIVED' },
                    deletedAt: null,
                },
                orderBy: { name: 'asc' },
                select: { id: true, code: true, name: true },
            }),
            this.prisma.user.findMany({
                where: {
                    active: true,
                    deletedAt: null,
                    role: { name: 'TECHNICIEN' },
                },
                orderBy: { email: 'asc' },
                select: { id: true, email: true },
            }),
        ]);
        return { equipments, technicians };
    }
    async getSummary() {
        const openStatuses = { notIn: ['RESOLVED', 'CLOSED'] };
        const [openCount, urgentOpenCount, diagnosisCount, waitingPartsCount] = await Promise.all([
            this.prisma.incident.count({
                where: { status: openStatuses, deletedAt: null },
            }),
            this.prisma.incident.count({
                where: {
                    status: openStatuses,
                    priority: 'URGENT',
                    deletedAt: null,
                },
            }),
            this.prisma.incident.count({
                where: { status: 'DIAGNOSIS', deletedAt: null },
            }),
            this.prisma.incident.count({
                where: { status: 'WAITING_PARTS', deletedAt: null },
            }),
        ]);
        return { openCount, urgentOpenCount, diagnosisCount, waitingPartsCount };
    }
    async create(dto, reporter) {
        const equipment = await this.prisma.equipment.findFirst({
            where: { id: dto.equipmentId, deletedAt: null },
            select: { id: true, administrativeStatus: true },
        });
        if (!equipment) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (equipment.administrativeStatus === 'ARCHIVED') {
            throw new BadRequestException('Un incident ne peut pas être déclaré sur un équipement archivé.');
        }
        const reference = `INC-${new Date().getFullYear()}-${randomUUID()
            .replace(/-/g, '')
            .slice(0, 8)
            .toUpperCase()}`;
        try {
            return await this.prisma.$transaction(async (transaction) => {
                const incident = await transaction.incident.create({
                    data: {
                        reference,
                        equipmentId: dto.equipmentId,
                        reportedById: reporter.id,
                        problemType: dto.problemType,
                        description: dto.description,
                        priority: dto.priority ?? 'MEDIUM',
                        status: 'NEW',
                    },
                    select: INCIDENT_LIST_SELECT,
                });
                const audit = await transaction.auditLog.create({
                    data: {
                        userId: reporter.id,
                        action: 'CREATED',
                        entity: 'INCIDENT',
                        entityId: incident.id,
                        changes: {
                            status: 'NEW',
                            priority: incident.priority,
                            problemType: incident.problemType,
                        },
                    },
                });
                await this.notifications.publish(transaction, audit.id, [reporter.id], {
                    title: `Nouvel incident · ${incident.reference}`,
                    message: `Un nouvel incident a été signalé pour l’appareil « ${incident.equipment.name} » (code : ${incident.equipment.code}).`,
                    entityType: 'INCIDENT',
                    entityId: incident.id,
                    personalizeRecipient: true,
                });
                return incident;
            });
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002') {
                throw new ConflictException('Une référence identique existe déjà. Réessayez la déclaration.');
            }
            throw error;
        }
    }
    async getById(id) {
        const incident = await this.prisma.incident.findFirst({
            where: { id, deletedAt: null },
            select: INCIDENT_DETAIL_SELECT,
        });
        if (!incident) {
            throw new NotFoundException('Incident introuvable.');
        }
        const history = await this.prisma.auditLog.findMany({
            where: { entity: 'INCIDENT', entityId: id },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: {
                id: true,
                action: true,
                changes: true,
                createdAt: true,
                user: { select: { id: true, email: true } },
            },
        });
        return { ...incident, history };
    }
    async updateStatus(id, dto, actor) {
        const current = await this.prisma.incident.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                equipmentId: true,
                reportedById: true,
                status: true,
                technicianId: true,
            },
        });
        if (!current) {
            throw new NotFoundException('Incident introuvable.');
        }
        if (actor.role !== 'ADMIN' && current.technicianId !== actor.id) {
            throw new ForbiddenException('Seul le technicien responsable peut faire évoluer cet incident.');
        }
        if (!isIncidentStatus(current.status)) {
            throw new ConflictException('Le statut actuel de l’incident est invalide.');
        }
        if (!ALLOWED_TRANSITIONS[current.status].includes(dto.status)) {
            throw new BadRequestException(`Transition de statut impossible : ${current.status} → ${dto.status}.`);
        }
        return this.prisma.$transaction(async (transaction) => {
            const updated = await transaction.incident.updateMany({
                where: { id, status: current.status, deletedAt: null },
                data: { status: dto.status },
            });
            if (updated.count !== 1) {
                throw new ConflictException('L’incident a été modifié par une autre requête. Rechargez la fiche.');
            }
            const incident = await transaction.incident.findFirst({
                where: { id, deletedAt: null },
                select: INCIDENT_LIST_SELECT,
            });
            if (!incident) {
                throw new NotFoundException('Incident introuvable.');
            }
            const audit = await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'STATUS_CHANGED',
                    entity: 'INCIDENT',
                    entityId: id,
                    changes: {
                        fromStatus: current.status,
                        toStatus: dto.status,
                        comment: dto.comment ?? null,
                    },
                },
            });
            await this.notifications.publish(transaction, audit.id, [current.reportedById, current.technicianId].filter((userId) => userId !== null), {
                title: `Incident ${incident.reference} · ${dto.status}`,
                message: `${incident.equipment.code} · statut mis à jour`,
                entityType: 'INCIDENT',
                entityId: incident.id,
            });
            await this.equipmentStatus.synchronize(transaction, current.equipmentId, actor.id, `INCIDENT_${dto.status}`, dto.status === 'RESOLVED' || dto.status === 'CLOSED'
                ? 'FUNCTIONAL'
                : 'DEFECTIVE');
            return incident;
        });
    }
    async assignTechnician(id, dto, actor) {
        const [incident, technician] = await Promise.all([
            this.prisma.incident.findFirst({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    reference: true,
                    equipmentId: true,
                    reportedById: true,
                    technicianId: true,
                    equipment: { select: { code: true } },
                },
            }),
            this.prisma.user.findFirst({
                where: {
                    id: dto.technicianId,
                    active: true,
                    deletedAt: null,
                    role: { name: 'TECHNICIEN' },
                },
                select: { id: true },
            }),
        ]);
        if (!incident) {
            throw new NotFoundException('Incident introuvable.');
        }
        if (!technician) {
            throw new BadRequestException('Le compte sélectionné n’est pas un technicien actif.');
        }
        if (incident.technicianId === technician.id) {
            throw new BadRequestException('Ce technicien est déjà responsable de l’incident.');
        }
        return this.prisma.$transaction(async (transaction) => {
            const updated = await transaction.incident.updateMany({
                where: { id, technicianId: incident.technicianId, deletedAt: null },
                data: { technicianId: technician.id },
            });
            if (updated.count !== 1) {
                throw new ConflictException('L’incident a été modifié par une autre requête. Rechargez la fiche.');
            }
            const result = await transaction.incident.findFirst({
                where: { id, deletedAt: null },
                select: INCIDENT_LIST_SELECT,
            });
            if (!result) {
                throw new NotFoundException('Incident introuvable.');
            }
            const audit = await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'TECHNICIAN_ASSIGNED',
                    entity: 'INCIDENT',
                    entityId: id,
                    changes: {
                        fromTechnicianId: incident.technicianId,
                        toTechnicianId: technician.id,
                    },
                },
            });
            await this.notifications.publish(transaction, audit.id, [technician.id, incident.reportedById], {
                title: `Technicien assigné · ${result.reference}`,
                message: `${result.equipment.code} · nouvel intervenant`,
                entityType: 'INCIDENT',
                entityId: result.id,
            });
            return result;
        });
    }
};
IncidentsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EquipmentStatusService,
        NotificationsService])
], IncidentsService);
export { IncidentsService };
//# sourceMappingURL=incidents.service.js.map