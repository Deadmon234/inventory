import { PrismaService } from '../prisma/prisma.service.js';
import type { ReportFiltersDto } from './reports.dto.js';
export declare class ReportsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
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
    get(filters: ReportFiltersDto): Promise<{
        filters: {
            from: string | null;
            to: string | null;
            departmentId: string | null;
            locationId: string | null;
            categoryId: string | null;
        };
        equipment: {
            total: number;
            byOperatingStatus: {
                status: string;
                count: number;
            }[];
            availability: {
                available: number;
                assigned: number;
                maintenance: number;
                outOfService: number;
                defective: number;
            };
            byDepartment: {
                id: string;
                name: string;
                count: number;
            }[];
            byLocation: {
                id: string;
                name: string;
                count: number;
            }[];
            byCategory: {
                id: string;
                name: string;
                count: number;
            }[];
        };
        incidents: {
            total: number;
            byStatus: {
                status: string;
                count: number;
            }[];
            byPriority: {
                status: string;
                count: number;
            }[];
            averageResolutionHours: number | null;
            topEquipments: {
                id: string;
                code: string;
                name: string;
                count: number;
            }[];
        };
        maintenance: {
            total: number;
            byStatus: {
                status: string;
                count: number;
            }[];
            overdueCount: number;
            completedCost: number;
            averageDurationHours: number | null;
        };
        assignments: {
            total: number;
            byStatus: {
                id: string | null;
                count: number;
            }[];
            byBeneficiary: {
                id: string | null;
                count: number;
            }[];
        };
    }>;
    private dateRange;
    private groupEquipment;
}
