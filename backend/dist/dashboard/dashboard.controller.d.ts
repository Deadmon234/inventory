import type { AuthenticatedUser } from '../auth/auth.types.js';
import { DashboardService } from './dashboard.service.js';
export declare class DashboardController {
    private readonly dashboardService;
    constructor(dashboardService: DashboardService);
    getSummary(user: AuthenticatedUser): Promise<{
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
