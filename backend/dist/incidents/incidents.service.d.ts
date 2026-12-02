import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AssignIncidentTechnicianDto, CreateIncidentDto, ListIncidentsDto, UpdateIncidentStatusDto } from './incidents.dto.js';
export declare class IncidentsService {
    private readonly prisma;
    private readonly equipmentStatus;
    private readonly notifications;
    constructor(prisma: PrismaService, equipmentStatus: EquipmentStatusService, notifications: NotificationsService);
    list(query: ListIncidentsDto): Promise<{
        items: {
            equipment: {
                name: string;
                id: string;
                brand: string | null;
                model: string | null;
                code: string;
            };
            priority: string;
            id: string;
            status: string;
            createdAt: Date;
            updatedAt: Date;
            description: string;
            equipmentId: string;
            reference: string;
            technicianId: string | null;
            technician: {
                id: string;
                email: string;
            } | null;
            problemType: string;
            reportedById: string;
            reportedAt: Date;
            reportedBy: {
                id: string;
                email: string;
            };
        }[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    getFilters(): Promise<{
        equipments: {
            name: string;
            id: string;
            code: string;
        }[];
        technicians: {
            id: string;
            email: string;
        }[];
    }>;
    getSummary(): Promise<{
        openCount: number;
        urgentOpenCount: number;
        diagnosisCount: number;
        waitingPartsCount: number;
    }>;
    create(dto: CreateIncidentDto, reporter: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        priority: string;
        id: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        equipmentId: string;
        reference: string;
        technicianId: string | null;
        technician: {
            id: string;
            email: string;
        } | null;
        problemType: string;
        reportedById: string;
        reportedAt: Date;
        reportedBy: {
            id: string;
            email: string;
        };
    }>;
    getById(id: string): Promise<{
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
        priority: string;
        id: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        maintenance: {
            result: string | null;
            id: string;
            startedAt: Date | null;
            endedAt: Date | null;
            interventionType: string;
            repairCost: Prisma.Decimal | null;
        }[];
        description: string;
        equipmentId: string;
        reference: string;
        technicianId: string | null;
        technician: {
            id: string;
            email: string;
        } | null;
        problemType: string;
        reportedById: string;
        reportedAt: Date;
        reportedBy: {
            id: string;
            email: string;
        };
    }>;
    updateStatus(id: string, dto: UpdateIncidentStatusDto, actor: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        priority: string;
        id: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        equipmentId: string;
        reference: string;
        technicianId: string | null;
        technician: {
            id: string;
            email: string;
        } | null;
        problemType: string;
        reportedById: string;
        reportedAt: Date;
        reportedBy: {
            id: string;
            email: string;
        };
    }>;
    assignTechnician(id: string, dto: AssignIncidentTechnicianDto, actor: AuthenticatedUser): Promise<{
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        priority: string;
        id: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        equipmentId: string;
        reference: string;
        technicianId: string | null;
        technician: {
            id: string;
            email: string;
        } | null;
        problemType: string;
        reportedById: string;
        reportedAt: Date;
        reportedBy: {
            id: string;
            email: string;
        };
    }>;
}
