import { Test, TestingModule } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import { createHash } from 'node:crypto';
import { AuthService } from './auth.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const transaction = {
    passwordResetToken: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    emailOutbox: { deleteMany: vi.fn() },
    user: { updateMany: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  const prisma = {
    user: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const jwt = {
    signAsync: vi.fn(),
    verifyAsync: vi.fn(),
  };
  const emailOutbox = { enqueue: vi.fn() };
  const config = {
    get: vi.fn(() => 'google-client-id'),
    getOrThrow: vi.fn(() => 'http://localhost:3000'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (operation: (tx: typeof transaction) => Promise<unknown>) =>
        operation(transaction),
    );
    emailOutbox.enqueue.mockResolvedValue(undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: EmailOutboxService, useValue: emailOutbox },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('authenticates active users and returns a bearer token without credentials', async () => {
    const passwordHash = await hash('correct-horse-battery-staple', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      email: 'admin@peex.example',
      passwordHash,
      active: true,
      tokenVersion: 0,
      role: { name: 'ADMIN' },
    });
    jwt.signAsync
      .mockResolvedValueOnce('signed-access-token')
      .mockResolvedValueOnce('signed-refresh-token');

    await expect(
      service.login(' ADMIN@PEEX.EXAMPLE ', 'correct-horse-battery-staple'),
    ).resolves.toEqual({
      accessToken: 'signed-access-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      refreshToken: 'signed-refresh-token',
      user: {
        id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
        email: 'admin@peex.example',
        role: 'ADMIN',
      },
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: 'admin@peex.example' },
      }),
    );
    expect(jwt.signAsync).toHaveBeenNthCalledWith(
      1,
      {
        sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
        ver: 0,
        tokenUse: 'access',
      },
      { expiresIn: '15m' },
    );
    expect(jwt.signAsync).toHaveBeenNthCalledWith(2, {
      sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      ver: 0,
      tokenUse: 'refresh',
    });
  });

  it('rejects unknown, inactive, or incorrectly authenticated users', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login('missing@peex.example', 'password')).rejects.toMatchObject({
      status: 401,
    });

    prisma.user.findUnique.mockResolvedValue({
      id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      email: 'inactive@peex.example',
      passwordHash: await hash('correct-password', 4),
      active: false,
      tokenVersion: 0,
      role: { name: 'AGENT' },
    });
    await expect(
      service.login('inactive@peex.example', 'correct-password'),
    ).rejects.toMatchObject({ status: 401 });
    await expect(
      service.login('inactive@peex.example', 'wrong-password'),
    ).rejects.toMatchObject({ status: 401 });
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  // Tests de connexion Google désactivés avec la fonctionnalité.

  it('renews an expired access token from the browser session cookie', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      ver: 0,
      tokenUse: 'refresh',
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      email: 'admin@peex.example',
      active: true,
      deletedAt: null,
      tokenVersion: 0,
      role: { name: 'ADMIN' },
    });
    jwt.signAsync.mockResolvedValue('renewed-access-token');

    await expect(service.refresh('refresh-session-token')).resolves.toEqual({
      accessToken: 'renewed-access-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
        email: 'admin@peex.example',
        role: 'ADMIN',
      },
    });
    expect(jwt.verifyAsync).toHaveBeenCalledWith('refresh-session-token');
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770' },
      }),
    );
    expect(jwt.signAsync).toHaveBeenCalledWith(
      {
        sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
        ver: 0,
        tokenUse: 'access',
      },
      { expiresIn: '15m' },
    );
  });

  it('rejects a refresh token after its session is revoked', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      ver: 0,
      tokenUse: 'refresh',
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
      email: 'admin@peex.example',
      active: true,
      deletedAt: null,
      tokenVersion: 1,
      role: { name: 'ADMIN' },
    });

    await expect(
      service.refresh('revoked-refresh-token'),
    ).rejects.toMatchObject({ status: 401 });
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('revokes existing access tokens when logging out', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.logout('e7ba8a75-26ef-4a2d-a209-827d4c11a770'),
    ).resolves.toBeUndefined();
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770' },
      data: { tokenVersion: { increment: 1 } },
    });
  });

  it('queues a reset link without revealing whether an email exists', async () => {
    const response = {
      message:
        'Si un compte actif correspond à cette adresse, un lien de réinitialisation lui sera envoyé.',
    };
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.requestPasswordReset('missing@peex.example'),
    ).resolves.toEqual(response);
    expect(prisma.$transaction).not.toHaveBeenCalled();

    prisma.user.findUnique.mockResolvedValue({
      id: 'inactive-user-id',
      email: 'inactive@peex.example',
      active: false,
    });
    await expect(
      service.requestPasswordReset('inactive@peex.example'),
    ).resolves.toEqual(response);
    expect(prisma.$transaction).not.toHaveBeenCalled();

    prisma.user.findUnique.mockResolvedValue({
      id: 'user-id',
      email: 'admin@peex.example',
      active: true,
    });
    transaction.passwordResetToken.findUnique.mockResolvedValue(null);
    transaction.passwordResetToken.upsert.mockResolvedValue({});

    await expect(
      service.requestPasswordReset('ADMIN@PEEX.EXAMPLE'),
    ).resolves.toEqual(response);

    const queuedEmail = emailOutbox.enqueue.mock.calls[0][1][0];
    const token = new URL(
      queuedEmail.text.match(/https?:\/\/\S+/)?.[0] ?? '',
    ).searchParams.get('token');
    if (!token) throw new Error('Expected reset token in the queued email.');
    expect(token).toMatch(/^[a-f\d]{64}$/i);
    expect(transaction.passwordResetToken.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          userId: 'user-id',
          tokenHash: createHash('sha256').update(token).digest('hex'),
        }),
      }),
    );
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(
      transaction,
      expect.arrayContaining([
        expect.objectContaining({
          purpose: 'PASSWORD_RESET',
          recipient: 'admin@peex.example',
        }),
      ]),
    );
  });

  it('consumes a reset token once and revokes existing sessions', async () => {
    const token = 'a'.repeat(64);
    const tokenHash = createHash('sha256').update(token).digest('hex');
    transaction.passwordResetToken.findUnique
      .mockResolvedValueOnce({
        id: 'reset-id',
        userId: 'user-id',
        expiresAt: new Date(Date.now() + 60_000),
        user: { active: true },
      })
      .mockResolvedValueOnce(null);
    transaction.passwordResetToken.deleteMany.mockResolvedValue({ count: 1 });
    transaction.user.updateMany.mockResolvedValue({ count: 1 });
    transaction.auditLog.create.mockResolvedValue({});

    await expect(
      service.resetPassword(token, 'new-secure-password'),
    ).resolves.toEqual({
      message: 'Votre mot de passe a été réinitialisé.',
    });
    expect(transaction.passwordResetToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash },
      select: expect.any(Object),
    });
    expect(transaction.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id', active: true, deletedAt: null },
        data: expect.objectContaining({
          tokenVersion: { increment: 1 },
          passwordHash: expect.any(String),
        }),
      }),
    );
    await expect(
      service.resetPassword(token, 'new-secure-password'),
    ).rejects.toMatchObject({ status: 400 });
    expect(transaction.user.updateMany).toHaveBeenCalledOnce();
  });

  it('rejects expired or missing reset tokens', async () => {
    transaction.passwordResetToken.findUnique.mockResolvedValue(null);
    await expect(
      service.resetPassword('b'.repeat(64), 'new-secure-password'),
    ).rejects.toMatchObject({ status: 400 });
    expect(transaction.user.updateMany).not.toHaveBeenCalled();

    transaction.passwordResetToken.findUnique.mockResolvedValue({
      id: 'expired-reset-id',
      userId: 'user-id',
      expiresAt: new Date(Date.now() - 1_000),
      user: { active: true },
    });
    await expect(
      service.resetPassword('c'.repeat(64), 'new-secure-password'),
    ).rejects.toMatchObject({ status: 400 });
    expect(transaction.passwordResetToken.deleteMany).not.toHaveBeenCalled();
  });
});
