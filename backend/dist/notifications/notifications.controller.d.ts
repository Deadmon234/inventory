import type { AuthenticatedUser } from '../auth/auth.types.js';
import { NotificationsService } from './notifications.service.js';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    list(user: AuthenticatedUser): Promise<{
        items: {
            id: string;
            userId: string;
            deduplicationKey: string;
            createdAt: Date;
            entityId: string;
            title: string;
            message: string;
            entityType: string;
            readAt: Date | null;
        }[];
        unreadCount: number;
    }>;
    markAllRead(user: AuthenticatedUser): Promise<{
        updatedCount: number;
    }>;
    markRead(id: string, user: AuthenticatedUser): Promise<{
        id: string;
        userId: string;
        deduplicationKey: string;
        createdAt: Date;
        entityId: string;
        title: string;
        message: string;
        entityType: string;
        readAt: Date | null;
    }>;
}
