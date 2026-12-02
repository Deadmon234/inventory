import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

type NotificationEntityType = 'INCIDENT' | 'MAINTENANCE';

type NotificationContent = {
  title: string;
  message: string;
  entityType: NotificationEntityType;
  entityId: string;
};

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailOutbox: EmailOutboxService,
  ) {}

  async publish(
    transaction: Prisma.TransactionClient,
    eventId: string,
    userIds: string[],
    content: NotificationContent,
  ): Promise<void> {
    const settings = await transaction.appSetting.findUniqueOrThrow({
      where: { id: 1 },
      select: { notificationsEnabled: true },
    });
    if (!settings.notificationsEnabled) return;

    const managers = await transaction.user.findMany({
      where: {
        active: true,
        role: { name: { in: ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR'] } },
      },
      select: { id: true },
    });
    const recipients = [...new Set([...managers.map(({ id }) => id), ...userIds])];
    if (recipients.length === 0) return;

    const created = await transaction.notification.createManyAndReturn({
      data: recipients.map((userId) => ({
        userId,
        deduplicationKey: `EVENT:${eventId}:${userId}`,
        ...content,
      })),
      skipDuplicates: true,
      select: { id: true, userId: true, title: true, message: true },
    });
    await this.queueNotificationEmails(transaction, created);
  }

  async listForUser(userId: string) {
    await this.ensureOverdueReminders();
    const [items, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 30,
      }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, unreadCount };
  }

  async markRead(id: string, userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
    if (result.count === 0) {
      const notification = await this.prisma.notification.findFirst({
        where: { id, userId },
      });
      if (!notification) throw new NotFoundException('Notification introuvable.');
      return notification;
    }
    return this.prisma.notification.findFirstOrThrow({
      where: { id, userId },
    });
  }

  async markAllRead(userId: string) {
    const updatedAt = new Date();
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: updatedAt },
    });
    return { updatedCount: result.count };
  }

  async ensureOverdueReminders(): Promise<void> {
    const settings = await this.prisma.appSetting.findUniqueOrThrow({
      where: { id: 1 },
      select: { notificationsEnabled: true, maintenanceAlerts: true },
    });
    if (!settings.notificationsEnabled || !settings.maintenanceAlerts) return;

    const today = new Date().toISOString().slice(0, 10);
    const overdue = await this.prisma.maintenanceRecord.findMany({
      where: { status: 'PLANNED', plannedAt: { lt: new Date() } },
      select: {
        id: true,
        reference: true,
        technicianId: true,
        equipment: { select: { code: true, name: true } },
      },
    });
    if (overdue.length === 0) return;

    const managers = await this.prisma.user.findMany({
      where: {
        active: true,
        role: { name: { in: ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR'] } },
      },
      select: { id: true },
    });
    const managerIds = managers.map(({ id }) => id);
    const data = overdue.flatMap((maintenance) =>
      [...new Set([...managerIds, maintenance.technicianId])].map((userId) => ({
        userId,
        deduplicationKey: `REMINDER:${maintenance.id}:${today}:${userId}`,
        title: `Maintenance en retard · ${maintenance.reference}`,
        message: `${maintenance.equipment.code} · ${maintenance.equipment.name} — intervention planifiée non démarrée.`,
        entityType: 'MAINTENANCE',
        entityId: maintenance.id,
      })),
    );
    if (data.length === 0) return;
    await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.notification.createManyAndReturn({
        data,
        skipDuplicates: true,
        select: { id: true, userId: true, title: true, message: true },
      });
      await this.queueNotificationEmails(transaction, created);
    });
  }

  private async queueNotificationEmails(
    transaction: Prisma.TransactionClient,
    notifications: {
      id: string;
      userId: string;
      title: string;
      message: string;
    }[],
  ): Promise<void> {
    if (notifications.length === 0) return;
    const users = await transaction.user.findMany({
      where: {
        id: { in: [...new Set(notifications.map(({ userId }) => userId))] },
        active: true,
      },
      select: { id: true, email: true },
    });
    const emailByUserId = new Map(users.map(({ id, email }) => [id, email]));
    await this.emailOutbox.enqueue(
      transaction,
      notifications.flatMap((notification) => {
        const recipient = emailByUserId.get(notification.userId);
        if (!recipient) return [];
        return [
          {
            userId: notification.userId,
            recipient,
            purpose: 'NOTIFICATION' as const,
            deduplicationKey: `NOTIFICATION:${notification.id}`,
            subject: notification.title,
            text: `${notification.title}\n\n${notification.message}\n\nConnectez-vous à PEEX Inventory pour consulter le détail.`,
          },
        ];
      }),
    );
  }
}
