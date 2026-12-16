import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const transaction = {
    user: {
      create: vi.fn(),
    },
    passwordResetToken: {
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(),
  };
  const emailOutbox = { enqueue: vi.fn() };
  const config = { getOrThrow: vi.fn(() => 'https://inventory.example.test') };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (operation: (tx: typeof transaction) => Promise<unknown>) =>
        operation(transaction),
    );
    transaction.user.create.mockResolvedValue({
      id: 'user-id',
      email: 'agent@example.test',
      active: true,
      createdAt: new Date('2026-12-03T11:00:00.000Z'),
      role: { name: 'AGENT' },
    });
    emailOutbox.enqueue.mockResolvedValue(undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: EmailOutboxService, useValue: emailOutbox },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get(UsersService);
  });

  it('creates an account, in-app welcome notification, and password setup email', async () => {
    const result = await service.create(
      { email: 'agent@example.test', role: 'AGENT' },
      { id: 'admin-id', email: 'admin@example.test', role: 'ADMIN' },
    );

    expect(result).toMatchObject({
      id: 'user-id',
      email: 'agent@example.test',
      role: 'AGENT',
    });
    expect(transaction.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'agent@example.test',
          passwordHash: expect.stringMatching(/^\$2[aby]\$/),
        }),
      }),
    );
    expect(transaction.passwordResetToken.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-id',
          tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
          expiresAt: expect.any(Date),
        }),
      }),
    );
    expect(transaction.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-id',
          entityType: 'ACCOUNT',
          title: 'Bienvenue sur PEEX Inventory',
        }),
      }),
    );
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(
      transaction,
      [
        expect.objectContaining({
          userId: 'user-id',
          recipient: 'agent@example.test',
          purpose: 'ACCOUNT_SETUP',
          subject: expect.stringContaining('Agent'),
          html: expect.stringContaining('Logo%20PeeX%20Inventory%20moderne.png'),
        }),
      ],
    );
  });
});
