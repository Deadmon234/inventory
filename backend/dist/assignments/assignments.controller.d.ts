import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AssignmentsService } from './assignments.service.js';
import { CreateAssignmentDto, ListAssignmentsDto, ReturnAssignmentDto } from './assignments.dto.js';
export declare class AssignmentsController {
    private readonly assignmentsService;
    constructor(assignmentsService: AssignmentsService);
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
    create(body: CreateAssignmentDto, user: AuthenticatedUser): Promise<{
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
    returnAssignment(id: string, body: ReturnAssignmentDto): Promise<{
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
}
