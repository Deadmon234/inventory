import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AssignMaintenanceTechnicianDto, CreateMaintenanceDto, ListMaintenanceDto, UpdateMaintenanceDto } from './maintenance.dto.js';
import { MaintenanceService } from './maintenance.service.js';
export declare class MaintenanceController {
    private readonly maintenanceService;
    constructor(maintenanceService: MaintenanceService);
    list(query: ListMaintenanceDto, user: AuthenticatedUser): Promise<{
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
            repairCost: import("@prisma/client/runtime/library").Decimal | null;
            technician: {
                id: string;
                email: string;
            };
        }[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    getFilters(user: AuthenticatedUser): Promise<{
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
    getSummary(user: AuthenticatedUser): Promise<{
        totalCount: number;
        plannedCount: number;
        inProgressCount: number;
        completedCount: number;
        completedThisMonthCount: number;
        cancelledCount: number;
        monthlyCost: number;
    }>;
    getById(id: string, user: AuthenticatedUser): Promise<{
        history: {
            user: {
                id: string;
                email: string;
            } | null;
            id: string;
            createdAt: Date;
            action: string;
            changes: import("@prisma/client/runtime/library").JsonValue;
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
        repairCost: import("@prisma/client/runtime/library").Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    create(body: CreateMaintenanceDto, user: AuthenticatedUser): Promise<{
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
        repairCost: import("@prisma/client/runtime/library").Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    update(id: string, body: UpdateMaintenanceDto, user: AuthenticatedUser): Promise<{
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
        repairCost: import("@prisma/client/runtime/library").Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
    assignTechnician(id: string, body: AssignMaintenanceTechnicianDto, user: AuthenticatedUser): Promise<{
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
        repairCost: import("@prisma/client/runtime/library").Decimal | null;
        technician: {
            id: string;
            email: string;
        };
    }>;
}
