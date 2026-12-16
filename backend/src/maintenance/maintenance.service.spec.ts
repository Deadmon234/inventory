import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { MaintenanceService } from './maintenance.service.js';

describe('MaintenanceService', () => {
  let service: MaintenanceService;
  const prisma = {
    maintenanceRecord: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      aggregate: vi.fn(),
    },
    equipment: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    incident: { findFirst: vi.fn(), findMany: vi.fn() },
    user: { findFirst: vi.fn(), findMany: vi.fn() },
    auditLog: { findMany: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  };
  const notifications = { publish: vi.fn() };
  const admin = {
    id: 'admin-id',
    email: 'admin@example.invalid',
    role: 'ADMIN',
  };
  const technician = {
    id: 'technician-id',
    email: 'technician@example.invalid',
    role: 'TECHNICIEN',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
    prisma.auditLog.create.mockResolvedValue({ id: 'audit-id' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaintenanceService,
        { provide: EquipmentStatusService, useValue: { synchronize: vi.fn() } },
        { provide: NotificationsService, useValue: notifications },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<MaintenanceService>(MaintenanceService);
  });

  it('scopes technicians to their own records while listing', async () => {
    prisma.maintenanceRecord.findMany.mockResolvedValue([]);
    prisma.maintenanceRecord.count.mockResolvedValue(0);

    await expect(
      service.list({ page: 1, pageSize: 5 }, technician),
    ).resolves.toEqual({ items: [], page: 1, pageSize: 5, total: 0 });
    expect(prisma.maintenanceRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { technicianId: technician.id, deletedAt: null },
      }),
    );
  });

  it('returns summary counts and completed monthly repair costs', async () => {
    prisma.maintenanceRecord.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    prisma.maintenanceRecord.aggregate.mockResolvedValue({
      _sum: { repairCost: '1250.50' },
    });

    await expect(service.getSummary(admin)).resolves.toEqual({
      totalCount: 12,
      plannedCount: 3,
      inProgressCount: 2,
      completedCount: 5,
      completedThisMonthCount: 1,
      cancelledCount: 2,
      monthlyCost: 1250.5,
    });
  });

  it('creates a planned intervention and writes an audit event', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });
    prisma.user.findFirst.mockResolvedValue({ id: technician.id });
    prisma.maintenanceRecord.create.mockResolvedValue({
      id: 'maintenance-id',
      reference: 'MAI-2026-12345678',
      status: 'PLANNED',
      interventionType: 'Maintenance préventive',
      equipment: { code: 'EQ-001', name: 'Ordinateur Dell' },
    });

    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          technicianId: technician.id,
          plannedAt: '2026-12-01T10:00:00.000Z',
          interventionType: 'Maintenance préventive',
        },
        admin,
      ),
    ).resolves.toMatchObject({
      id: 'maintenance-id',
      status: 'PLANNED',
      reference: expect.stringMatching(/^MAI-\d{4}-[A-F0-9]{8}$/),
    });
    expect(prisma.maintenanceRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          equipmentId: 'equipment-id',
          technicianId: technician.id,
          status: 'PLANNED',
          plannedAt: new Date('2026-12-01T10:00:00.000Z'),
        }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'CREATED',
          entity: 'MAINTENANCE_RECORD',
          entityId: 'maintenance-id',
        }),
      }),
    );
    expect(notifications.publish).toHaveBeenCalledWith(
      prisma,
      'audit-id',
      [technician.id],
      {
        title: 'Maintenance planifiée · MAI-2026-12345678',
        message:
          'Une intervention de maintenance « Maintenance préventive » a été planifiée pour l’équipement « Ordinateur Dell » (code : EQ-001, référence : MAI-2026-12345678).',
        entityType: 'MAINTENANCE',
        entityId: 'maintenance-id',
      },
    );
  });

  it('rejects archived equipment, mismatched incidents and invalid technicians', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ARCHIVED',
    });
    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          technicianId: technician.id,
          plannedAt: '2026-12-01T10:00:00.000Z',
          interventionType: 'Diagnostic',
        },
        admin,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });
    prisma.incident.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          incidentId: 'incident-id',
          technicianId: technician.id,
          plannedAt: '2026-12-01T10:00:00.000Z',
          interventionType: 'Diagnostic',
        },
        admin,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.incident.findFirst.mockResolvedValue({ id: 'incident-id' });
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          incidentId: 'incident-id',
          technicianId: 'inactive-user',
          plannedAt: '2026-12-01T10:00:00.000Z',
          interventionType: 'Diagnostic',
        },
        admin,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('starts planned interventions and records the status transition', async () => {
    prisma.maintenanceRecord.findFirst
      .mockResolvedValueOnce({
        id: 'maintenance-id',
        equipmentId: 'equipment-id',
        status: 'PLANNED',
        technicianId: technician.id,
      })
      .mockResolvedValueOnce({
        id: 'maintenance-id',
        reference: 'MAI-2026-12345678',
        status: 'IN_PROGRESS',
        technicianId: technician.id,
        interventionType: 'Diagnostic',
        equipment: { code: 'EQ-001', name: 'Ordinateur Dell' },
      });
    prisma.maintenanceRecord.updateMany.mockResolvedValue({ count: 1 });
    prisma.equipment.findFirst.mockResolvedValue({
      operatingStatus: 'FUNCTIONAL',
    });

    await expect(
      service.update(
        'maintenance-id',
        { status: 'IN_PROGRESS' },
        technician,
      ),
    ).resolves.toMatchObject({ status: 'IN_PROGRESS' });
    expect(prisma.maintenanceRecord.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'maintenance-id',
          status: 'PLANNED',
          technicianId: technician.id,
          deletedAt: null,
        },
        data: expect.objectContaining({
          status: 'IN_PROGRESS',
          startedAt: expect.any(Date),
        }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'STATUS_CHANGED',
          changes: {
            fromStatus: 'PLANNED',
            toStatus: 'IN_PROGRESS',
          },
        }),
      }),
    );
    expect(notifications.publish).toHaveBeenCalledWith(
      prisma,
      'audit-id',
      [technician.id],
      {
        title: 'Maintenance MAI-2026-12345678 · IN_PROGRESS',
        message:
          'Le statut de l’intervention « MAI-2026-12345678 » est passé à « IN_PROGRESS » pour l’équipement « Ordinateur Dell » (code : EQ-001).',
        entityType: 'MAINTENANCE',
        entityId: 'maintenance-id',
      },
    );
  });

  it('rejects invalid transitions and changes by another technician', async () => {
    prisma.maintenanceRecord.findFirst.mockResolvedValue({
      id: 'maintenance-id',
      status: 'PLANNED',
      technicianId: technician.id,
    });
    await expect(
      service.update(
        'maintenance-id',
        { status: 'COMPLETED' },
        technician,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.update(
        'maintenance-id',
        { status: 'IN_PROGRESS' },
        { id: 'other-technician', email: 'other@example.invalid', role: 'TECHNICIEN' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.maintenanceRecord.updateMany).not.toHaveBeenCalled();
  });

  it('returns history and restricts details to the assigned technician', async () => {
    prisma.maintenanceRecord.findFirst.mockResolvedValue({
      id: 'maintenance-id',
      technicianId: technician.id,
      history: undefined,
    });

    await expect(
      service.getById('maintenance-id', {
        id: 'other-technician',
        email: 'other@example.invalid',
        role: 'TECHNICIEN',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.auditLog.findMany).not.toHaveBeenCalled();

    prisma.maintenanceRecord.findFirst.mockResolvedValue({
      id: 'maintenance-id',
      technicianId: technician.id,
    });
    prisma.auditLog.findMany.mockResolvedValue([{ id: 'history-id' }]);
    await expect(service.getById('maintenance-id', technician)).resolves
      .toMatchObject({
        id: 'maintenance-id',
        history: [{ id: 'history-id' }],
      });
  });

  it('allows only administrators to reassign an active intervention', async () => {
    prisma.maintenanceRecord.findFirst.mockResolvedValue({
      id: 'maintenance-id',
      status: 'IN_PROGRESS',
      technicianId: 'previous-technician',
    });
    await expect(
      service.assignTechnician(
        'maintenance-id',
        { technicianId: technician.id },
        technician,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    prisma.user.findFirst.mockResolvedValue({ id: technician.id });
    prisma.maintenanceRecord.updateMany.mockResolvedValue({ count: 1 });
    prisma.maintenanceRecord.findFirst.mockResolvedValueOnce({
      id: 'maintenance-id',
      status: 'IN_PROGRESS',
      technicianId: 'previous-technician',
    }).mockResolvedValueOnce({
      id: 'maintenance-id',
      reference: 'MAI-2026-12345678',
      status: 'IN_PROGRESS',
      technicianId: technician.id,
      interventionType: 'Diagnostic',
      equipment: { code: 'EQ-001', name: 'Ordinateur Dell' },
    });
    await expect(
      service.assignTechnician(
        'maintenance-id',
        { technicianId: technician.id },
        admin,
      ),
    ).resolves.toMatchObject({ technicianId: technician.id });
    expect(notifications.publish).toHaveBeenCalledWith(
      prisma,
      'audit-id',
      [technician.id],
      {
        title: 'Maintenance assignée · MAI-2026-12345678',
        message:
          'Le technicien responsable de l’intervention « MAI-2026-12345678 » (Diagnostic) a été modifié pour l’équipement « Ordinateur Dell » (code : EQ-001).',
        entityType: 'MAINTENANCE',
        entityId: 'maintenance-id',
      },
    );
  });

  it('rejects missing interventions', async () => {
    prisma.maintenanceRecord.findFirst.mockResolvedValue(null);
    await expect(
      service.getById('missing-id', admin),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
