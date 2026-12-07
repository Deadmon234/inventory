import { EmailOutboxService } from './email-outbox.service.js';
import { EmailService } from './email.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('EmailOutboxService', () => {
  const prisma = {
    passwordResetToken: {
      findUnique: vi.fn(),
    },
    emailOutbox: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
  };
  const email = {
    isConfigured: true,
    send: vi.fn(),
  };
  let service: EmailOutboxService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new EmailOutboxService(
      prisma as unknown as PrismaService,
      email as unknown as EmailService,
    );
    prisma.emailOutbox.findMany.mockResolvedValue([
      {
        id: 'email-id',
        attempts: 0,
        recipient: 'user@peex.example',
        subject: 'Notification',
        text: 'Message',
        purpose: 'NOTIFICATION',
      },
    ]);
    prisma.emailOutbox.updateMany.mockResolvedValue({ count: 1 });
    prisma.emailOutbox.update.mockResolvedValue({});
    email.send.mockResolvedValue(undefined);
  });

  it('sends a claimed message and marks it as sent', async () => {
    await service.processPending();

    expect(email.send).toHaveBeenCalledWith(
      'user@peex.example',
      'Notification',
      'Message',
    );
    expect(prisma.emailOutbox.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'email-id' },
        data: expect.objectContaining({
          status: 'SENT',
          lockedAt: null,
          lastError: null,
        }),
      }),
    );
  });

  it('passes branded HTML through the outbox to the mail transport', async () => {
    prisma.emailOutbox.findMany.mockResolvedValue([
      {
        id: 'welcome-email-id',
        attempts: 0,
        recipient: 'employee@peex.example',
        subject: 'Bienvenue',
        text: 'Bienvenue sur PEEX Inventory',
        html: '<h1>Bienvenue</h1>',
        purpose: 'WELCOME',
        userId: null,
      },
    ]);

    await service.processPending();

    expect(email.send).toHaveBeenCalledWith(
      'employee@peex.example',
      'Bienvenue',
      'Bienvenue sur PEEX Inventory',
      '<h1>Bienvenue</h1>',
    );
  });

  it('schedules a failed delivery for retry', async () => {
    email.send.mockRejectedValue(new Error('SMTP unavailable'));

    await service.processPending();

    expect(prisma.emailOutbox.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'email-id' },
        data: expect.objectContaining({
          status: 'PENDING',
          lockedAt: null,
          lastError: 'SMTP_DELIVERY_FAILED',
          nextAttemptAt: expect.any(Date),
        }),
      }),
    );
  });

  it('does not send a superseded password reset email', async () => {
    prisma.emailOutbox.findMany.mockResolvedValue([
      {
        id: 'expired-reset-email',
        userId: 'user-id',
        purpose: 'PASSWORD_RESET',
        deduplicationKey: 'PASSWORD_RESET:old-token-hash',
        attempts: 0,
      },
    ]);
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      tokenHash: 'new-token-hash',
      expiresAt: new Date(Date.now() + 60_000),
    });

    await service.processPending();

    expect(email.send).not.toHaveBeenCalled();
    expect(prisma.emailOutbox.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'expired-reset-email' },
        data: expect.objectContaining({
          status: 'FAILED',
          lockedAt: null,
          lastError: 'PASSWORD_RESET_LINK_EXPIRED',
        }),
      }),
    );
  });

  it('does not send an expired password reset email', async () => {
    prisma.emailOutbox.findMany.mockResolvedValue([
      {
        id: 'expired-reset-email',
        userId: 'user-id',
        purpose: 'PASSWORD_RESET',
        deduplicationKey: 'PASSWORD_RESET:expired-token-hash',
        attempts: 0,
      },
    ]);
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      tokenHash: 'expired-token-hash',
      expiresAt: new Date(Date.now() - 1_000),
    });

    await service.processPending();

    expect(email.send).not.toHaveBeenCalled();
    expect(prisma.emailOutbox.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'expired-reset-email' },
        data: expect.objectContaining({
          status: 'FAILED',
          lastError: 'PASSWORD_RESET_LINK_EXPIRED',
        }),
      }),
    );
  });

  it('validates account setup links before sending them', async () => {
    prisma.emailOutbox.findMany.mockResolvedValue([
      {
        id: 'account-setup-email',
        userId: 'user-id',
        purpose: 'ACCOUNT_SETUP',
        deduplicationKey: 'ACCOUNT_SETUP:setup-token-hash',
        attempts: 0,
      },
    ]);
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      tokenHash: 'setup-token-hash',
      expiresAt: new Date(Date.now() + 60_000),
    });

    await service.processPending();

    expect(prisma.passwordResetToken.findUnique).toHaveBeenCalledWith({
      where: { userId: 'user-id' },
      select: { tokenHash: true, expiresAt: true },
    });
    expect(email.send).toHaveBeenCalledOnce();
  });
});
