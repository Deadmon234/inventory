import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AssignMaintenanceTechnicianDto, CreateMaintenanceDto, ListMaintenanceDto, UpdateMaintenanceDto } from './maintenance.dto.js';
export declare class MaintenanceService {
    private readonly prisma;
    private readonly equipmentStatus;
    private readonly notifications;
    constructor(prisma: PrismaService, equipmentStatus: EquipmentStatusService, notifications: NotificationsService);
    list(query: ListMaintenanceDto, actor: AuthenticatedUser): Promise<{
        items: {
            equipment: {
                name: string;
                id: string;
                brand: string | null;
                model: string | null;
                code: string;
            };
            incident: {
                id: string;
                status: string;
                reference: string;
            } | null;
            result: string | null;
            id: string;
            status: string;
            createdAt: Date;
            comment: string | null;
            equipmentId: string;
            reference: string;
            incidentId: string | null;
            technicianId: string;
            plannedAt: Date | null;
            startedAt: Date | null;
            endedAt: Date | null;
            cancelledAt: Date | null;
            interventionType: string;
            diagnosis: string | null;
            actions: string | null;
            replacedParts: string | null;
            repairCost: Prisma.Decimal | null;
            technician: {
                id: string;
                email: string;
            };
        }[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    getFilters(actor: AuthenticatedUser): Promise<{
        equipments: {
            name: string;
            id: string;
            code: string;
        }[];
        incidents: {
            equipment: {
                name: string;
                code: string;
            };
            id: string;
            equipmentId: string;
            reference: string;
        }[];
        technicians: {
            id: string;
            email: string;
        }[];
    }>;
    getSummary(actor: AuthenticatedUser): Promise<{
        totalCount: number;
        plannedCount: number;
        inProgressCount: number;
        completedCount: number;
        completedThisMonthCount: number;
        cancelledCount: number;
        monthlyCost: number;
    }>;
    create(dto: CreateMaintenanceDto, actor: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        incident: {
            id: string;
            status: string;
            reference: string;
        } | null;
        result: string | null;
        id: string;
        status: string;
        createdAt: Date;
        comment: string | null;
        equipmentId: string;
        reference: string;
        incidentId: string | null;
        technicianId: string;
        plannedAt: Date | null;
        startedAt: Date | null;
        endedAt: Date | null;
        cancelledAt: Date | null;
        interventionType: string;
        diagnosis: string | null;
        actions: string | null;
        replacedParts: string | null;
        repairCost: Prisma.Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    getById(id: string, actor: AuthenticatedUser): Promise<{
        history: {
            user: {
                id: string;
                email: string;
            } | null;
            id: string;
            createdAt: Date;
            action: string;
            changes: Prisma.JsonValue;
        }[];
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        incident: {
            id: string;
            status: string;
            reference: string;
        } | null;
        result: string | null;
        id: string;
        status: string;
        createdAt: Date;
        comment: string | null;
        equipmentId: string;
        reference: string;
        incidentId: string | null;
        technicianId: string;
        plannedAt: Date | null;
        startedAt: Date | null;
        endedAt: Date | null;
        cancelledAt: Date | null;
        interventionType: string;
        diagnosis: string | null;
        actions: string | null;
        replacedParts: string | null;
        repairCost: Prisma.Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    update(id: string, dto: UpdateMaintenanceDto, actor: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        incident: {
            id: string;
            status: string;
            reference: string;
        } | null;
        result: string | null;
        id: string;
        status: string;
        createdAt: Date;
        comment: string | null;
        equipmentId: string;
        reference: string;
        incidentId: string | null;
        technicianId: string;
        plannedAt: Date | null;
        startedAt: Date | null;
        endedAt: Date | null;
        cancelledAt: Date | null;
        interventionType: string;
        diagnosis: string | null;
        actions: string | null;
        replacedParts: string | null;
        repairCost: Prisma.Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    assignTechnician(id: string, dto: AssignMaintenanceTechnicianDto, actor: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        incident: {
            id: string;
            status: string;
            reference: string;
        } | null;
        result: string | null;
        id: string;
        status: string;
        createdAt: Date;
        comment: string | null;
        equipmentId: string;
        reference: string;
        incidentId: string | null;
        technicianId: string;
        plannedAt: Date | null;
        startedAt: Date | null;
        endedAt: Date | null;
        cancelledAt: Date | null;
        interventionType: string;
        diagnosis: string | null;
        actions: string | null;
        replacedParts: string | null;
        repairCost: Prisma.Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    private scopeWhere;
    private assertCanAccess;
    private validateTechnician;
}
