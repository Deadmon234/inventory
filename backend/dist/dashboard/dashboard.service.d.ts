import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
export declare class DashboardService {
    private readonly prisma;
    private readonly notifications;
    constructor(prisma: PrismaService, notifications: NotificationsService);
    getSummary(userId: string): Promise<{
        equipmentCount: number;
        availableCount: number;
        assignedCount: number;
        maintenanceCount: number;
        defectiveCount: number;
        openIncidentCount: number;
        overdueMaintenanceCount: number;
        unreadNotificationCount: number;
        recentEquipments: {
            hasActiveAssignment: boolean;
            assignments: undefined;
            category: {
                name: string;
            };
            location: {
                name: string;
            } | null;
            name: string;
            id: string;
            updatedAt: Date;
            brand: string | null;
            model: string | null;
            operatingStatus: string;
            code: string;
        }[];
        recentActivities: {
            occurredAt: string;
            id: string;
            kind: string;
            title: string;
            description: string;
        }[];
    }>;
}
