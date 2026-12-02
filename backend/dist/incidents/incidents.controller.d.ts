import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AssignIncidentTechnicianDto, CreateIncidentDto, ListIncidentsDto, UpdateIncidentStatusDto } from './incidents.dto.js';
import { IncidentsService } from './incidents.service.js';
export declare class IncidentsController {
    private readonly incidentsService;
    constructor(incidentsService: IncidentsService);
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
    getById(id: string): Promise<{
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
            repairCost: import("@prisma/client/runtime/library").Decimal | null;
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
    create(body: CreateIncidentDto, user: AuthenticatedUser): Promise<{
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
    updateStatus(id: string, body: UpdateIncidentStatusDto, user: AuthenticatedUser): Promise<{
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
    assignTechnician(id: string, body: AssignIncidentTechnicianDto, user: AuthenticatedUser): Promise<{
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
