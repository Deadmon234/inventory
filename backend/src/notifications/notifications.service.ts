import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { createBrandedEmail } from '../email/welcome-email.js';
import { PrismaService } from '../prisma/prisma.service.js';

type NotificationEntityType = 'INCIDENT' | 'MAINTENANCE';

type NotificationContent = {
  title: string;
  message: string;
  entityType: NotificationEntityType;
  entityId: string;
  personalizeRecipient?: boolean;
};

type NotificationAction =
  | 'archive'
  | 'restore'
  | 'delete'
  | 'favorite'
  | 'unfavorite';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailOutbox: EmailOutboxService,
    private readonly config: ConfigService,
  ) {}

  // Déduplique les notifications de l’événement et met leurs e-mails en file.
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
        deletedAt: null,
        role: { name: { in: ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR'] } },
      },
      select: { id: true },
    });
    const recipients = [...new Set([...managers.map(({ id }) => id), ...userIds])];
    if (recipients.length === 0) return;

    const {
      personalizeRecipient = false,
      ...notificationContent
    } = content;
    const recipientNames = personalizeRecipient
      ? await this.findRecipientNames(transaction, recipients)
      : new Map<string, string>();
    const created = await transaction.notification.createManyAndReturn({
      data: recipients.map((userId) => {
        const recipientName = recipientNames.get(userId);
        return {
          userId,
          deduplicationKey: `EVENT:${eventId}:${userId}`,
          ...notificationContent,
          message:
            personalizeRecipient && recipientName
              ? `Bonjour ${recipientName},\n\n${notificationContent.message}`
              : notificationContent.message,
        };
      }),
      skipDuplicates: true,
      select: { id: true, userId: true, title: true, message: true },
    });
    await this.queueNotificationEmails(
      transaction,
      created,
      personalizeRecipient
        ? { recipientNames, message: notificationContent.message }
        : undefined,
    );
  }

  // Charge les notifications du compte et actualise les rappels échus.
  async listForUser(userId: string, view = 'active', cursor?: string) {
    if (!['active', 'archived', 'favorites'].includes(view)) {
      throw new BadRequestException('Filtre de notifications invalide.');
    }
    await this.ensureOverdueReminders();
    const where: Prisma.NotificationWhereInput = {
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

  // Applique les actions uniquement aux éléments visibles du compte courant.
  async applyBulkAction(
    userId: string,
    action: NotificationAction,
    ids: string[],
  ) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      id: { in: ids },
      deletedAt: null,
    };
    const now = new Date();
    let data: Prisma.NotificationUpdateManyMutationInput;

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

  // Marque comme lue une notification appartenant à son destinataire.
  async markRead(id: string, userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null, deletedAt: null },
      data: { readAt: new Date() },
    });
    if (result.count === 0) {
      const notification = await this.prisma.notification.findFirst({
        where: { id, userId, deletedAt: null },
      });
      if (!notification) throw new NotFoundException('Notification introuvable.');
      return notification;
    }
    return this.prisma.notification.findFirstOrThrow({
      where: { id, userId },
    });
  }

  // Marque en une opération toutes les notifications non lues du compte.
  async markAllRead(userId: string) {
    const updatedAt = new Date();
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null, archivedAt: null, deletedAt: null },
      data: { readAt: updatedAt },
    });
    return { updatedCount: result.count };
  }

  // Génère une fois par jour les rappels de maintenance échue si l’option est active.
  async ensureOverdueReminders(): Promise<void> {
    const settings = await this.prisma.appSetting.findUniqueOrThrow({
      where: { id: 1 },
      select: { notificationsEnabled: true, maintenanceAlerts: true },
    });
    if (!settings.notificationsEnabled || !settings.maintenanceAlerts) return;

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
    if (overdue.length === 0) return;

    const managers = await this.prisma.user.findMany({
      where: {
        active: true,
        deletedAt: null,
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
        message: `L’intervention « ${maintenance.reference} » (${maintenance.interventionType}) est en retard pour l’équipement « ${maintenance.equipment.name} » (code : ${maintenance.equipment.code}).`,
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

  // Prépare les e-mails associés aux notifications persistées.
  private async queueNotificationEmails(
    transaction: Prisma.TransactionClient,
    notifications: {
      id: string;
      userId: string;
      title: string;
      message: string;
    }[],
    options?: {
      recipientNames: Map<string, string>;
      message: string;
    },
  ): Promise<void> {
    if (notifications.length === 0) return;
    const users = await transaction.user.findMany({
      where: {
        id: { in: [...new Set(notifications.map(({ userId }) => userId))] },
        active: true,
        deletedAt: null,
      },
      select: { id: true, email: true },
    });
    const emailByUserId = new Map(users.map(({ id, email }) => [id, email]));
    const frontendUrl = this.config.getOrThrow<string>('FRONTEND_URL');
    await this.emailOutbox.enqueue(
      transaction,
      notifications.flatMap((notification) => {
        const recipient = emailByUserId.get(notification.userId);
        if (!recipient) return [];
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
            purpose: 'NOTIFICATION' as const,
            deduplicationKey: `NOTIFICATION:${notification.id}`,
            subject: notification.title,
            ...content,
          },
        ];
      }),
    );
  }

  // Personnalise la salutation uniquement si l’adresse correspond à un profil unique.
  private async findRecipientNames(
    transaction: Prisma.TransactionClient,
    recipientIds: string[],
  ): Promise<Map<string, string>> {
    const users = await transaction.user.findMany({
      where: { id: { in: recipientIds } },
      select: { id: true, email: true },
    });
    if (users.length === 0) return new Map();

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
    const employeesByEmail = new Map<
      string,
      { firstname: string; lastname: string }[]
    >();
    for (const employee of employees) {
      if (!employee.email) continue;
      const email = employee.email.toLowerCase();
      const matches = employeesByEmail.get(email) ?? [];
      matches.push(employee);
      employeesByEmail.set(email, matches);
    }

    const names = new Map<string, string>();
    for (const user of users) {
      const matches = employeesByEmail.get(user.email.toLowerCase()) ?? [];
      if (matches.length !== 1) continue;
      const fullName =
        `${matches[0].firstname} ${matches[0].lastname}`.trim();
      if (fullName) names.set(user.id, fullName);
    }
    return names;
  }
}
