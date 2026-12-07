import type { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
export declare const TRASH_TYPES: readonly ["EQUIPMENT", "ASSIGNMENT", "INCIDENT", "MAINTENANCE", "USER", "CATEGORY", "DEPARTMENT", "LOCATION", "EMPLOYEE"];
export type TrashType = (typeof TRASH_TYPES)[number];
export type TrashItem = {
    id: string;
    type: TrashType;
    label: string;
    details: string;
    deletedAt: string;
};
export declare class TrashService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(actor: AuthenticatedUser): Promise<{
        types: {
            id: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
            label: string;
        }[];
        items: TrashItem[];
    }>;
    moveToTrash(typeValue: string, id: string, actor: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        deletedAt: string;
    }>;
    restore(typeValue: string, id: string, actor: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        restored: boolean;
    }>;
    permanentlyDelete(typeValue: string, id: string, actor: AuthenticatedUser): Promise<{
        id: string;
        type: "EMPLOYEE" | "USER" | "MAINTENANCE" | "EQUIPMENT" | "DEPARTMENT" | "LOCATION" | "INCIDENT" | "ASSIGNMENT" | "CATEGORY";
        permanentlyDeleted: boolean;
    }>;
    private parseType;
    private canAccessType;
    private assertCanAccessType;
    private listType;
    private findRecord;
    private assertUserCanBeTrashed;
    private updateDeletedState;
    private deleteTrashedRecord;
}
