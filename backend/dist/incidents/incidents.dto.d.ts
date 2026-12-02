export declare const INCIDENT_STATUSES: readonly ["NEW", "DIAGNOSIS", "WAITING_PARTS", "RESOLVED", "CLOSED"];
export declare const INCIDENT_PRIORITIES: readonly ["LOW", "MEDIUM", "HIGH", "URGENT"];
export declare class ListIncidentsDto {
    page: number;
    pageSize: number;
    status?: (typeof INCIDENT_STATUSES)[number];
    priority?: (typeof INCIDENT_PRIORITIES)[number];
    equipmentId?: string;
    q?: string;
}
export declare class CreateIncidentDto {
    equipmentId: string;
    problemType: string;
    description: string;
    priority?: (typeof INCIDENT_PRIORITIES)[number];
}
export declare class UpdateIncidentStatusDto {
    status: (typeof INCIDENT_STATUSES)[number];
    comment?: string;
}
export declare class AssignIncidentTechnicianDto {
    technicianId: string;
}
