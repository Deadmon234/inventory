export declare const MAINTENANCE_STATUSES: readonly ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
export declare class ListMaintenanceDto {
    page: number;
    pageSize: number;
    status?: (typeof MAINTENANCE_STATUSES)[number];
    equipmentId?: string;
    incidentId?: string;
    technicianId?: string;
    q?: string;
}
export declare class CreateMaintenanceDto {
    equipmentId: string;
    incidentId?: string;
    technicianId?: string;
    plannedAt: string;
    interventionType: string;
    diagnosis?: string | null;
    actions?: string | null;
    replacedParts?: string | null;
    repairCost?: number | null;
    result?: string | null;
    comment?: string | null;
}
export declare class UpdateMaintenanceDto {
    status?: (typeof MAINTENANCE_STATUSES)[number];
    plannedAt?: string;
    interventionType?: string;
    diagnosis?: string | null;
    actions?: string | null;
    replacedParts?: string | null;
    repairCost?: number | null;
    result?: string | null;
    comment?: string | null;
}
export declare class AssignMaintenanceTechnicianDto {
    technicianId: string;
}
