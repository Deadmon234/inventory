import type { AuthenticatedUser } from '../auth/auth.types.js';
import { EquipmentsService } from './equipments.service.js';
import { CreateEquipmentDto, UpdateEquipmentCharacteristicsDto, ListEquipmentsDto, UpdateEquipmentDto } from './equipments.dto.js';
export declare class EquipmentsController {
    private readonly equipmentsService;
    constructor(equipmentsService: EquipmentsService);
    list(query: ListEquipmentsDto): Promise<{
        items: {
            id: string;
            code: string;
            name: string;
            brand: string | null;
            model: string | null;
            operatingStatus: string;
            administrativeStatus: string;
            lastVerifiedAt: Date | null;
            hasCharacteristics: boolean;
            category: {
                name: string;
                id: string;
            };
            location: {
                name: string;
                id: string;
            } | null;
            hasActiveAssignment: boolean;
        }[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    getFilters(): Promise<{
        categories: {
            name: string;
            id: string;
        }[];
        departments: {
            name: string;
            id: string;
        }[];
        locations: {
            name: string;
            id: string;
        }[];
    }>;
    getSummary(): Promise<{
        equipmentCount: number;
        availableCount: number;
        assignedCount: number;
        maintenanceCount: number;
        outOfServiceCount: number;
    }>;
    getById(id: string): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
    create(body: CreateEquipmentDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
    update(id: string, body: UpdateEquipmentDto, user: AuthenticatedUser): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
    updateCharacteristics(id: string, body: UpdateEquipmentCharacteristicsDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
    archive(id: string): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
    unarchive(id: string): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        category: {
            name: string;
            id: string;
        };
        location: {
            name: string;
            id: string;
        } | null;
        name: string;
        id: string;
        description: string | null;
        brand: string | null;
        model: string | null;
        serialNumber: string | null;
        acquisitionDate: Date | null;
        owner: string | null;
        acquisitionPrice: import("@prisma/client/runtime/library").Decimal | null;
        warrantyMonths: number | null;
        operatingStatus: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        categoryId: string;
        code: string;
        characteristics: {
            name: string;
            id: string;
            value: string;
        }[];
        administrativeStatus: string;
        lastVerifiedAt: Date | null;
    }>;
}
