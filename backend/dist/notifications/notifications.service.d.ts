import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
type NotificationEntityType = 'INCIDENT' | 'MAINTENANCE';
type NotificationContent = {
    title: string;
    message: string;
    entityType: NotificationEntityType;
    entityId: string;
    personalizeRecipient?: boolean;
};
type NotificationAction = 'archive' | 'restore' | 'delete' | 'favorite' | 'unfavorite';
export declare class NotificationsService {
    private readonly prisma;
    private readonly emailOutbox;
    private readonly config;
    constructor(prisma: PrismaService, emailOutbox: EmailOutboxService, config: ConfigService);
    publish(transaction: Prisma.TransactionClient, eventId: string, userIds: string[], content: NotificationContent): Promise<void>;
    listForUser(userId: string, view?: string, cursor?: string): Promise<{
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
    applyBulkAction(userId: string, action: NotificationAction, ids: string[]): Promise<{
        updatedCount: number;
    }>;
    markRead(id: string, userId: string): Promise<{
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
    markAllRead(userId: string): Promise<{
        updatedCount: number;
    }>;
    ensureOverdueReminders(): Promise<void>;
    private queueNotificationEmails;
    private findRecipientNames;
}
export {};
