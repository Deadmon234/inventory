export declare const ASSIGNMENT_BENEFICIARY_TYPES: readonly ["EMPLOYEE", "DEPARTMENT", "LOCATION"];
export declare const ASSIGNMENT_STATUSES: readonly ["ACTIVE", "RETURNED", "CANCELLED"];
export declare class ListAssignmentsDto {
    page: number;
    pageSize: number;
    status?: (typeof ASSIGNMENT_STATUSES)[number];
    equipmentId?: string;
    q?: string;
}
export declare class CreateAssignmentDto {
    equipmentId: string;
    beneficiaryType: (typeof ASSIGNMENT_BENEFICIARY_TYPES)[number];
    employeeId?: string;
    departmentId?: string;
    locationId?: string;
    assignedAt: string;
    comment?: string;
}
export declare class ReturnAssignmentDto {
    returnedAt: string;
    comment?: string;
}
