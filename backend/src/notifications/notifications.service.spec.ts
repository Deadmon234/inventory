import { Test } from '@nestjs/testing';
import { NotificationsService } from './notifications.service.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '@prisma/client';

describe('NotificationsService', () => {
  const prisma = {
    appSetting: { findUniqueOrThrow: vi.fn() },
    user: { findMany: vi.fn() },
    notification: { createManyAndReturn: vi.fn() },
  };
  const transaction = {
    appSetting: prisma.appSetting,
    user: prisma.user,
    notification: prisma.notification,
  };
  const emailOutbox = { enqueue: vi.fn() };
  let service: NotificationsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailOutboxService, useValue: emailOutbox },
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
      ]);
    prisma.notification.createManyAndReturn.mockResolvedValue([
      {
        id: 'notification-1',
        userId: 'manager-id',
        title: 'Nouvel incident',
        message: 'PC-001 · écran cassé',
      },
      {
        id: 'notification-2',
        userId: 'reporter-id',
        title: 'Nouvel incident',
        message: 'PC-001 · écran cassé',
      },
    ]);

    await service.publish(
      transaction as unknown as Prisma.TransactionClient,
      'event-id',
      ['reporter-id'],
      {
        title: 'Nouvel incident',
        message: 'PC-001 · écran cassé',
        entityType: 'INCIDENT',
        entityId: 'incident-id',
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
        }),
        expect.objectContaining({
          userId: 'reporter-id',
          recipient: 'reporter@peex.example',
          purpose: 'NOTIFICATION',
          deduplicationKey: 'NOTIFICATION:notification-2',
        }),
      ]),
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
