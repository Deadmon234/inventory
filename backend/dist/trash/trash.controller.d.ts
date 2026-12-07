import type { AuthenticatedUser } from '../auth/auth.types.js';
import { TrashService } from './trash.service.js';
export declare class TrashController {
    private readonly trashService;
    constructor(trashService: TrashService);
    list(user: AuthenticatedUser): Promise<{
        types: {
            id: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
            label: string;
        }[];
        items: import("./trash.service.js").TrashItem[];
    }>;
    moveToTrash(type: string, id: string, user: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        deletedAt: string;
    }>;
    restore(type: string, id: string, user: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        restored: boolean;
    }>;
    permanentlyDelete(type: string, id: string, user: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        permanentlyDeleted: boolean;
    }>;
}
