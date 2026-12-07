import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TrashService } from './trash.service.js';

describe('TrashService', () => {
  let service: TrashService;
  const prisma = {
    equipment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    incident: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  const admin: AuthenticatedUser = {
    id: 'admin-id',
    email: 'admin@example.invalid',
    role: 'ADMIN',
  };
  const technician: AuthenticatedUser = {
    id: 'technician-id',
    email: 'technician@example.invalid',
    role: 'TECHNICIEN',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrashService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<TrashService>(TrashService);
  });

  it('moves an accessible record to trash and records the action', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      code: 'EQ-1',
      name: 'Portable',
      brand: 'PEEX',
    });
    prisma.equipment.updateMany.mockResolvedValue({ count: 1 });
    prisma.auditLog.create.mockResolvedValue({});

    await expect(
      service.moveToTrash('EQUIPMENT', 'equipment-id', admin),
    ).resolves.toMatchObject({
      id: 'equipment-id',
      type: 'EQUIPMENT',
    });
    expect(prisma.equipment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'equipment-id', deletedAt: null },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'MOVED_TO_TRASH',
          entity: 'EQUIPMENT',
          entityId: 'equipment-id',
        }),
      }),
    );
  });

  it('rejects roles that cannot manage references before querying records', async () => {
    await expect(
      service.moveToTrash('CATEGORY', 'category-id', technician),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.equipment.findFirst).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('allows a technician to restore an incident visible in their trash list', async () => {
    prisma.incident.findFirst.mockResolvedValue({
      reference: 'INC-1',
      problemType: 'Écran',
    });
    prisma.incident.updateMany.mockResolvedValue({ count: 1 });
    prisma.auditLog.create.mockResolvedValue({});

    await expect(
      service.restore('INCIDENT', 'incident-id', technician),
    ).resolves.toEqual({
      id: 'incident-id',
      type: 'INCIDENT',
      restored: true,
    });
    expect(prisma.incident.updateMany).toHaveBeenCalledWith({
      where: { id: 'incident-id', deletedAt: { not: null } },
      data: { deletedAt: null },
    });
  });
});
