import { Test } from '@nestjs/testing';
import { NotificationsService } from './notifications.service.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';

describe('NotificationsService', () => {
  const prisma = {
    appSetting: { findUniqueOrThrow: vi.fn() },
    user: { findMany: vi.fn() },
    employee: { findMany: vi.fn() },
    notification: { createManyAndReturn: vi.fn() },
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
          html: expect.stringContaining('Bonjour Mariam Ndiaye,'),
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
});
