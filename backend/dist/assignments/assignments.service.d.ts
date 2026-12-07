import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateAssignmentDto, ListAssignmentsDto, ReturnAssignmentDto } from './assignments.dto.js';
export declare class AssignmentsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(query: ListAssignmentsDto): Promise<{
        items: {
            department: {
                name: string;
                id: string;
            } | null;
            employee: {
                department: {
                    name: string;
                    id: string;
                } | null;
                id: string;
                firstname: string;
                lastname: string;
                type: string;
            } | null;
            location: {
                name: string;
                id: string;
            } | null;
            equipment: {
                name: string;
                id: string;
                brand: string | null;
                model: string | null;
                code: string;
            };
            id: string;
            status: string;
            departmentId: string | null;
            locationId: string | null;
            comment: string | null;
            equipmentId: string;
            beneficiaryType: string;
            employeeId: string | null;
            assignedAt: Date;
            returnedAt: Date | null;
            assignedBy: {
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
        employees: {
            id: string;
            firstname: string;
            lastname: string;
            type: string;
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
        totalCount: number;
        activeCount: number;
        returnedCount: number;
    }>;
    create(dto: CreateAssignmentDto, assignedById: string): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        employee: {
            department: {
                name: string;
                id: string;
            } | null;
            id: string;
            firstname: string;
            lastname: string;
            type: string;
        } | null;
        location: {
            name: string;
            id: string;
        } | null;
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        id: string;
        status: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        equipmentId: string;
        beneficiaryType: string;
        employeeId: string | null;
        assignedAt: Date;
        returnedAt: Date | null;
        assignedBy: {
            id: string;
            email: string;
        };
    }>;
    returnAssignment(id: string, dto: ReturnAssignmentDto): Promise<{
        department: {
            name: string;
            id: string;
        } | null;
        employee: {
            department: {
                name: string;
                id: string;
            } | null;
            id: string;
            firstname: string;
            lastname: string;
            type: string;
        } | null;
        location: {
            name: string;
            id: string;
        } | null;
        equipment: {
            name: string;
            id: string;
            brand: string | null;
            model: string | null;
            code: string;
        };
        id: string;
        status: string;
        departmentId: string | null;
        locationId: string | null;
        comment: string | null;
        equipmentId: string;
        beneficiaryType: string;
        employeeId: string | null;
        assignedAt: Date;
        returnedAt: Date | null;
        assignedBy: {
            id: string;
            email: string;
        };
    }>;
    private validateBeneficiary;
}
