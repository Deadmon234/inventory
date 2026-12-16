var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, Injectable, NotFoundException, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { createBrandedEmail } from '../email/welcome-email.js';
import { PrismaService } from '../prisma/prisma.service.js';
let NotificationsService = class NotificationsService {
    prisma;
    emailOutbox;
    config;
    constructor(prisma, emailOutbox, config) {
        this.prisma = prisma;
        this.emailOutbox = emailOutbox;
        this.config = config;
    }
    async publish(transaction, eventId, userIds, content) {
        const settings = await transaction.appSetting.findUniqueOrThrow({
            where: { id: 1 },
            select: { notificationsEnabled: true },
        });
        if (!settings.notificationsEnabled)
            return;
        const managers = await transaction.user.findMany({
            where: {
                active: true,
                deletedAt: null,
                role: { name: { in: ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR'] } },
            },
            select: { id: true },
        });
        const recipients = [...new Set([...managers.map(({ id }) => id), ...userIds])];
        if (recipients.length === 0)
            return;
        const { personalizeRecipient = false, ...notificationContent } = content;
        const recipientNames = personalizeRecipient
            ? await this.findRecipientNames(transaction, recipients)
            : new Map();
        const created = await transaction.notification.createManyAndReturn({
            data: recipients.map((userId) => {
                const recipientName = recipientNames.get(userId);
                return {
                    userId,
                    deduplicationKey: `EVENT:${eventId}:${userId}`,
                    ...notificationContent,
                    message: personalizeRecipient && recipientName
                        ? `Bonjour ${recipientName},\n\n${notificationContent.message}`
                        : notificationContent.message,
                };
            }),
            skipDuplicates: true,
            select: { id: true, userId: true, title: true, message: true },
        });
        await this.queueNotificationEmails(transaction, created, personalizeRecipient
            ? { recipientNames, message: notificationContent.message }
            : undefined);
    }
    async listForUser(userId, view = 'active', cursor) {
        if (!['active', 'archived', 'favorites'].includes(view)) {
            throw new BadRequestException('Filtre de notifications invalide.');
        }
        await this.ensureOverdueReminders();
        const where = {
            userId,
            deletedAt: null,
            archivedAt: view === 'archived' ? { not: null } : null,
            ...(view === 'favorites' ? { isFavorite: true } : {}),
        };
        const [items, unreadCount] = await Promise.all([
            this.prisma.notification.findMany({
                where,
                orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
                ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
                take: 31,
            }),
            this.prisma.notification.count({
                where: { userId, archivedAt: null, deletedAt: null, readAt: null },
            }),
        ]);
        const hasMore = items.length > 30;
        const page = items.slice(0, 30);
        return {
            items: page,
            unreadCount,
            nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
        };
    }
    async applyBulkAction(userId, action, ids) {
        const where = {
            userId,
            id: { in: ids },
            deletedAt: null,
        };
        const now = new Date();
        let data;
        switch (action) {
            case 'archive':
                where.archivedAt = null;
                data = { archivedAt: now };
                break;
            case 'restore':
                where.archivedAt = { not: null };
                data = { archivedAt: null };
                break;
            case 'delete':
                data = { deletedAt: now };
                break;
            case 'favorite':
                where.isFavorite = false;
                data = { isFavorite: true };
                break;
            case 'unfavorite':
                where.isFavorite = true;
                data = { isFavorite: false };
                break;
        }
        const result = await this.prisma.notification.updateMany({ where, data });
        return { updatedCount: result.count };
    }
    async markRead(id, userId) {
        const result = await this.prisma.notification.updateMany({
            where: { id, userId, readAt: null, deletedAt: null },
            data: { readAt: new Date() },
        });
        if (result.count === 0) {
            const notification = await this.prisma.notification.findFirst({
                where: { id, userId, deletedAt: null },
            });
            if (!notification)
                throw new NotFoundException('Notification introuvable.');
            return notification;
        }
        return this.prisma.notification.findFirstOrThrow({
            where: { id, userId },
        });
    }
    async markAllRead(userId) {
        const updatedAt = new Date();
        const result = await this.prisma.notification.updateMany({
            where: { userId, readAt: null, archivedAt: null, deletedAt: null },
            data: { readAt: updatedAt },
        });
        return { updatedCount: result.count };
    }
    async ensureOverdueReminders() {
        const settings = await this.prisma.appSetting.findUniqueOrThrow({
            where: { id: 1 },
            select: { notificationsEnabled: true, maintenanceAlerts: true },
        });
        if (!settings.notificationsEnabled || !settings.maintenanceAlerts)
            return;
        const today = new Date().toISOString().slice(0, 10);
        const overdue = await this.prisma.maintenanceRecord.findMany({
            where: {
                status: 'PLANNED',
                plannedAt: { lt: new Date() },
                deletedAt: null,
            },
            select: {
                id: true,
                reference: true,
                interventionType: true,
                technicianId: true,
                equipment: { select: { code: true, name: true } },
            },
        });
        if (overdue.length === 0)
            return;
        const managers = await this.prisma.user.findMany({
            where: {
                active: true,
                deletedAt: null,
                role: { name: { in: ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR'] } },
            },
            select: { id: true },
        });
        const managerIds = managers.map(({ id }) => id);
        const data = overdue.flatMap((maintenance) => [...new Set([...managerIds, maintenance.technicianId])].map((userId) => ({
            userId,
            deduplicationKey: `REMINDER:${maintenance.id}:${today}:${userId}`,
            title: `Maintenance en retard · ${maintenance.reference}`,
            message: `L’intervention « ${maintenance.reference} » (${maintenance.interventionType}) est en retard pour l’équipement « ${maintenance.equipment.name} » (code : ${maintenance.equipment.code}).`,
            entityType: 'MAINTENANCE',
            entityId: maintenance.id,
        })));
        if (data.length === 0)
            return;
        await this.prisma.$transaction(async (transaction) => {
            const created = await transaction.notification.createManyAndReturn({
                data,
                skipDuplicates: true,
                select: { id: true, userId: true, title: true, message: true },
            });
            await this.queueNotificationEmails(transaction, created);
        });
    }
    async queueNotificationEmails(transaction, notifications, options) {
        if (notifications.length === 0)
            return;
        const users = await transaction.user.findMany({
            where: {
                id: { in: [...new Set(notifications.map(({ userId }) => userId))] },
                active: true,
                deletedAt: null,
            },
            select: { id: true, email: true },
        });
        const emailByUserId = new Map(users.map(({ id, email }) => [id, email]));
        const frontendUrl = this.config.getOrThrow('FRONTEND_URL');
        await this.emailOutbox.enqueue(transaction, notifications.flatMap((notification) => {
            const recipient = emailByUserId.get(notification.userId);
            if (!recipient)
                return [];
            const recipientName = options?.recipientNames.get(notification.userId);
            const content = createBrandedEmail({
                frontendUrl,
                title: notification.title,
                greeting: recipientName ? `Bonjour ${recipientName},` : 'Bonjour,',
                paragraphs: [
                    options?.message ?? notification.message,
                    'Connectez-vous à PEEX Inventory pour consulter le détail.',
                ],
                action: {
                    label: 'Voir mes notifications',
                    url: new URL('/notifications', frontendUrl).toString(),
                },
            });
            return [
                {
                    userId: notification.userId,
                    recipient,
                    purpose: 'NOTIFICATION',
                    deduplicationKey: `NOTIFICATION:${notification.id}`,
                    subject: notification.title,
                    ...content,
                },
            ];
        }));
    }
    async findRecipientNames(transaction, recipientIds) {
        const users = await transaction.user.findMany({
            where: { id: { in: recipientIds } },
            select: { id: true, email: true },
        });
        if (users.length === 0)
            return new Map();
        const employees = await transaction.employee.findMany({
            where: {
                email: {
                    in: users.map(({ email }) => email),
                    mode: 'insensitive',
                },
                deletedAt: null,
            },
            select: { email: true, firstname: true, lastname: true },
        });
        const employeesByEmail = new Map();
        for (const employee of employees) {
            if (!employee.email)
                continue;
            const email = employee.email.toLowerCase();
            const matches = employeesByEmail.get(email) ?? [];
            matches.push(employee);
            employeesByEmail.set(email, matches);
        }
        const names = new Map();
        for (const user of users) {
            const matches = employeesByEmail.get(user.email.toLowerCase()) ?? [];
            if (matches.length !== 1)
                continue;
            const fullName = `${matches[0].firstname} ${matches[0].lastname}`.trim();
            if (fullName)
                names.set(user.id, fullName);
        }
        return names;
    }
};
NotificationsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EmailOutboxService,
        ConfigService])
], NotificationsService);
export { NotificationsService };
//# sourceMappingURL=notifications.service.js.map