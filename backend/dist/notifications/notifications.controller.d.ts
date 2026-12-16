import type { AuthenticatedUser } from '../auth/auth.types.js';
import { NotificationBulkActionDto, NotificationListQueryDto } from './notifications.dto.js';
import { NotificationsService } from './notifications.service.js';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    list(user: AuthenticatedUser, query: NotificationListQueryDto): Promise<{
        items: {
            id: string;
            userId: string;
            deduplicationKey: string;
            createdAt: Date;
            title: string;
            deletedAt: Date | null;
            entityId: string;
            message: string;
            entityType: string;
            readAt: Date | null;
            archivedAt: Date | null;
            isFavorite: boolean;
        }[];
        unreadCount: number;
        nextCursor: string | null;
    }>;
    bulkAction(input: NotificationBulkActionDto, user: AuthenticatedUser): Promise<{
        updatedCount: number;
    }>;
    markAllRead(user: AuthenticatedUser): Promise<{
        updatedCount: number;
    }>;
    markRead(id: string, user: AuthenticatedUser): Promise<{
        id: string;
        userId: string;
        deduplicationKey: string;
        createdAt: Date;
        title: string;
        deletedAt: Date | null;
        entityId: string;
        message: string;
        entityType: string;
        readAt: Date | null;
        archivedAt: Date | null;
        isFavorite: boolean;
    }>;
}
