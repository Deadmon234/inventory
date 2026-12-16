import { Test } from '@nestjs/testing';
import { NotificationsService } from './notifications.service.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';

describe('NotificationsService', () => {
  const prisma = {
    appSetting: { findUniqueOrThrow: vi.fn() },
    maintenanceRecord: { findMany: vi.fn() },
    user: { findMany: vi.fn() },
    employee: { findMany: vi.fn() },
    notification: {
      createManyAndReturn: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const transaction = {
    appSetting: prisma.appSetting,
    user: prisma.user,
    employee: prisma.employee,
    notification: prisma.notification,
  };
  const emailOutbox = { enqueue: vi.fn() };
  const config = {
    getOrThrow: vi.fn(() => 'https://inventory.example.test'),
  };
  let service: NotificationsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(transaction));
    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailOutboxService, useValue: emailOutbox },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get(NotificationsService);
  });

  it('queues an email for each newly persisted notification recipient', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: true,
    });
    prisma.user.findMany
      .mockResolvedValueOnce([{ id: 'manager-id' }])
      .mockResolvedValueOnce([
        { id: 'manager-id', email: 'manager@peex.example' },
        { id: 'reporter-id', email: 'reporter@peex.example' },
      ])
      .mockResolvedValueOnce([
        { id: 'manager-id', email: 'manager@peex.example' },
        { id: 'reporter-id', email: 'reporter@peex.example' },
      ]);
    prisma.employee.findMany.mockResolvedValue([
      {
        email: 'manager@peex.example',
        firstname: 'Mariam',
        lastname: 'Ndiaye',
      },
      {
        email: 'reporter@peex.example',
        firstname: 'Paul',
        lastname: 'Traoré',
      },
    ]);
    prisma.notification.createManyAndReturn.mockResolvedValue([
      {
        id: 'notification-1',
        userId: 'manager-id',
        title: 'Nouvel incident',
        message:
          'Bonjour Mariam Ndiaye,\n\nUn nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
      },
      {
        id: 'notification-2',
        userId: 'reporter-id',
        title: 'Nouvel incident',
        message:
          'Bonjour Paul Traoré,\n\nUn nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
      },
    ]);

    await service.publish(
      transaction as unknown as Prisma.TransactionClient,
      'event-id',
      ['reporter-id'],
      {
        title: 'Nouvel incident',
        message:
          'Un nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
        entityType: 'INCIDENT',
        entityId: 'incident-id',
        personalizeRecipient: true,
      },
    );

    expect(emailOutbox.enqueue).toHaveBeenCalledWith(
      transaction,
      expect.arrayContaining([
        expect.objectContaining({
          userId: 'manager-id',
          recipient: 'manager@peex.example',
          purpose: 'NOTIFICATION',
          deduplicationKey: 'NOTIFICATION:notification-1',
          html: expect.stringMatching(
            /Logo%20PeeX%20Inventory%20moderne\.png[\s\S]*Bonjour Mariam Ndiaye,/,
          ),
        }),
        expect.objectContaining({
          userId: 'reporter-id',
          recipient: 'reporter@peex.example',
          purpose: 'NOTIFICATION',
          deduplicationKey: 'NOTIFICATION:notification-2',
          html: expect.stringMatching(
            /Bonjour Paul Traoré,[\s\S]*« Ordinateur Dell » \(code : PC-001\)/,
          ),
        }),
      ]),
    );
    expect(prisma.notification.createManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({
            userId: 'manager-id',
            message:
              'Bonjour Mariam Ndiaye,\n\nUn nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
          }),
          expect.objectContaining({
            userId: 'reporter-id',
            message:
              'Bonjour Paul Traoré,\n\nUn nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
          }),
        ]),
      }),
    );
  });

  it('uses a neutral greeting when no employee matches the recipient email', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: true,
    });
    prisma.user.findMany
      .mockResolvedValueOnce([{ id: 'manager-id' }])
      .mockResolvedValueOnce([
        { id: 'manager-id', email: 'manager@peex.example' },
      ])
      .mockResolvedValueOnce([
        { id: 'manager-id', email: 'manager@peex.example' },
      ]);
    prisma.employee.findMany.mockResolvedValue([]);
    prisma.notification.createManyAndReturn.mockResolvedValue([
      {
        id: 'notification-1',
        userId: 'manager-id',
        title: 'Nouvel incident',
        message:
          'Un nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
      },
    ]);

    await service.publish(
      transaction as unknown as Prisma.TransactionClient,
      'event-id',
      [],
      {
        title: 'Nouvel incident',
        message:
          'Un nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
        entityType: 'INCIDENT',
        entityId: 'incident-id',
        personalizeRecipient: true,
      },
    );

    expect(prisma.notification.createManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            userId: 'manager-id',
            message:
              'Un nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : PC-001).',
          }),
        ],
      }),
    );
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(
      transaction,
      [
        expect.objectContaining({
          html: expect.stringMatching(
            /Bonjour,[\s\S]*« Ordinateur Dell » \(code : PC-001\)/,
          ),
        }),
      ],
    );
  });

  it('does not persist or queue notifications when notifications are disabled', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: false,
    });

    await service.publish(
      transaction as unknown as Prisma.TransactionClient,
      'event-id',
      ['user-id'],
      {
        title: 'Incident',
        message: 'Message',
        entityType: 'INCIDENT',
        entityId: 'incident-id',
      },
    );

    expect(prisma.notification.createManyAndReturn).not.toHaveBeenCalled();
    expect(emailOutbox.enqueue).not.toHaveBeenCalled();
  });

  it('lists only the selected account view and counts active unread notifications', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: false,
      maintenanceAlerts: false,
    });
    prisma.notification.findMany.mockResolvedValue([]);
    prisma.notification.count.mockResolvedValue(2);

    await expect(service.listForUser('user-id', 'favorites')).resolves.toEqual({
      items: [],
      unreadCount: 2,
      nextCursor: null,
    });
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-id',
          deletedAt: null,
          archivedAt: null,
          isFavorite: true,
        },
      }),
    );
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: {
        userId: 'user-id',
        archivedAt: null,
        deletedAt: null,
        readAt: null,
      },
    });
  });

  it('paginates notifications without dropping the next cursor', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: false,
      maintenanceAlerts: false,
    });
    prisma.notification.findMany.mockResolvedValue(
      Array.from({ length: 31 }, (_, index) => ({
        id: `notification-${index}`,
      })),
    );
    prisma.notification.count.mockResolvedValue(0);

    const result = await service.listForUser('user-id');

    expect(result.items).toHaveLength(30);
    expect(result.nextCursor).toBe('notification-29');
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 31 }),
    );
  });

  it('scopes bulk notification actions to the requesting user and hides deletions', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.applyBulkAction('user-id', 'delete', ['notification-id']),
    ).resolves.toEqual({ updatedCount: 1 });
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-id',
          id: { in: ['notification-id'] },
          deletedAt: null,
        },
        data: { deletedAt: expect.any(Date) },
      }),
    );
  });

  it('rejects unsupported notification views', async () => {
    await expect(
      service.listForUser('user-id', 'unknown'),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('formats overdue maintenance reminders with the equipment name and code', async () => {
    prisma.appSetting.findUniqueOrThrow.mockResolvedValue({
      notificationsEnabled: true,
      maintenanceAlerts: true,
    });
    prisma.maintenanceRecord.findMany.mockResolvedValue([
      {
        id: 'maintenance-id',
        reference: 'MAI-2026-12345678',
        interventionType: 'Maintenance préventive',
        technicianId: 'technician-id',
        equipment: { code: 'EQ-001', name: 'Ordinateur Dell' },
      },
    ]);
    prisma.user.findMany.mockResolvedValue([]);
    prisma.notification.createManyAndReturn.mockResolvedValue([]);

    await service.ensureOverdueReminders();

    expect(prisma.notification.createManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            title: 'Maintenance en retard · MAI-2026-12345678',
            message:
              'L’intervention « MAI-2026-12345678 » (Maintenance préventive) est en retard pour l’équipement « Ordinateur Dell » (code : EQ-001).',
            entityType: 'MAINTENANCE',
            entityId: 'maintenance-id',
          }),
        ],
      }),
    );
  });
});
