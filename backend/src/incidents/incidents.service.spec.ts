import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { EquipmentStatusService } from '../equipments/equipment-status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { IncidentsService } from './incidents.service.js';

describe('IncidentsService', () => {
  let service: IncidentsService;
  const prisma = {
    incident: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    equipment: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    user: { findMany: vi.fn(), findFirst: vi.fn() },
    auditLog: { findMany: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  };
  const notifications = { publish: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
    prisma.auditLog.create.mockResolvedValue({ id: 'audit-id' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentsService,
        { provide: EquipmentStatusService, useValue: { synchronize: vi.fn() } },
        { provide: NotificationsService, useValue: notifications },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<IncidentsService>(IncidentsService);
  });

  it('lists incidents with filters and pagination', async () => {
    prisma.incident.findMany.mockResolvedValue([{ id: 'incident-id' }]);
    prisma.incident.count.mockResolvedValue(1);

    await expect(
      service.list({
        page: 2,
        pageSize: 5,
        status: 'DIAGNOSIS',
        priority: 'URGENT',
        q: 'screen',
      }),
    ).resolves.toEqual({
      items: [{ id: 'incident-id' }],
      page: 2,
      pageSize: 5,
      total: 1,
    });
    expect(prisma.incident.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
        where: expect.objectContaining({
          status: 'DIAGNOSIS',
          priority: 'URGENT',
          OR: expect.arrayContaining([
            { reference: { contains: 'screen', mode: 'insensitive' } },
          ]),
        }),
      }),
    );
  });

  it('creates an incident for an active equipment and records its creation', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });
    prisma.incident.create.mockResolvedValue({
      id: 'incident-id',
      reference: 'INC-2026-12345678',
      priority: 'HIGH',
      problemType: 'Écran noir',
      equipment: { code: 'EQ-001', name: 'Ordinateur Dell' },
    });

    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          problemType: 'Écran noir',
          description: 'Ne s’allume plus.',
          priority: 'HIGH',
        },
        { id: 'reporter-id', email: 'reporter@example.invalid', role: 'AGENT' },
      ),
    ).resolves.toMatchObject({
      id: 'incident-id',
      reference: expect.stringMatching(/^INC-\d{4}-[A-F0-9]{8}$/),
    });
    expect(prisma.incident.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          equipmentId: 'equipment-id',
          reportedById: 'reporter-id',
          status: 'NEW',
          priority: 'HIGH',
        }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'reporter-id',
          action: 'CREATED',
          entity: 'INCIDENT',
          entityId: 'incident-id',
        }),
      }),
    );
    expect(notifications.publish).toHaveBeenCalledWith(
      prisma,
      'audit-id',
      ['reporter-id'],
      {
        title: expect.stringMatching(/^Nouvel incident · INC-2026-/),
        message:
          'Un nouvel incident a été signalé pour l’appareil « Ordinateur Dell » (code : EQ-001).',
        entityType: 'INCIDENT',
        entityId: 'incident-id',
        personalizeRecipient: true,
      },
    );
  });

  it('rejects archived equipment and unknown equipment', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ARCHIVED',
    });
    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          problemType: 'Panne',
          description: 'Description',
        },
        { id: 'reporter-id', email: 'reporter@example.invalid', role: 'AGENT' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.equipment.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        {
          equipmentId: 'missing-equipment',
          problemType: 'Panne',
          description: 'Description',
        },
        { id: 'reporter-id', email: 'reporter@example.invalid', role: 'AGENT' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('applies allowed status transitions and logs the actor and comment', async () => {
    prisma.incident.findFirst
      .mockResolvedValueOnce({
        id: 'incident-id',
        equipmentId: 'equipment-id',
        status: 'DIAGNOSIS',
        technicianId: 'technician-id',
      })
      .mockResolvedValueOnce({
        id: 'incident-id',
        reference: 'INC-2026-12345678',
        status: 'RESOLVED',
        equipment: { code: 'EQ-001' },
      });
    prisma.incident.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.updateStatus(
        'incident-id',
        { status: 'RESOLVED', comment: 'Écran remplacé.' },
        {
          id: 'technician-id',
          email: 'tech@example.invalid',
          role: 'TECHNICIEN',
        },
      ),
    ).resolves.toMatchObject({ status: 'RESOLVED' });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'STATUS_CHANGED',
          changes: {
            fromStatus: 'DIAGNOSIS',
            toStatus: 'RESOLVED',
            comment: 'Écran remplacé.',
          },
        }),
      }),
    );
  });

  it('rejects forbidden technician updates and invalid status transitions', async () => {
    prisma.incident.findFirst.mockResolvedValue({
      id: 'incident-id',
      status: 'NEW',
      technicianId: 'assigned-tech',
    });
    await expect(
      service.updateStatus(
        'incident-id',
        { status: 'DIAGNOSIS' },
        {
          id: 'other-tech',
          email: 'other@example.invalid',
          role: 'TECHNICIEN',
        },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      service.updateStatus(
        'incident-id',
        { status: 'CLOSED' },
        { id: 'admin-id', email: 'admin@example.invalid', role: 'ADMIN' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.incident.updateMany).not.toHaveBeenCalled();
  });

  it('assigns only active technician accounts and records the assignment', async () => {
    prisma.incident.findFirst
      .mockResolvedValueOnce({ id: 'incident-id', technicianId: null })
      .mockResolvedValueOnce({
        id: 'incident-id',
        reference: 'INC-2026-12345678',
        status: 'NEW',
        technicianId: 'technician-id',
        equipment: { code: 'EQ-001' },
      });
    prisma.user.findFirst.mockResolvedValue({ id: 'technician-id' });
    prisma.incident.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.assignTechnician(
        'incident-id',
        { technicianId: 'technician-id' },
        { id: 'admin-id', email: 'admin@example.invalid', role: 'ADMIN' },
      ),
    ).resolves.toMatchObject({ technicianId: 'technician-id' });
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'technician-id',
          active: true,
          deletedAt: null,
          role: { name: 'TECHNICIEN' },
        },
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'TECHNICIAN_ASSIGNED',
          changes: {
            fromTechnicianId: null,
            toTechnicianId: 'technician-id',
          },
        }),
      }),
    );
  });

  it('includes audit history and linked maintenance records in incident details', async () => {
    prisma.incident.findFirst.mockResolvedValue({
      id: 'incident-id',
      maintenance: [{ id: 'maintenance-id' }],
    });
    prisma.auditLog.findMany.mockResolvedValue([{ id: 'history-id' }]);

    await expect(service.getById('incident-id')).resolves.toEqual({
      id: 'incident-id',
      maintenance: [{ id: 'maintenance-id' }],
      history: [{ id: 'history-id' }],
    });
  });

  it('returns counts for open, urgent, diagnosis and waiting-parts incidents', async () => {
    prisma.incident.count
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1);

    await expect(service.getSummary()).resolves.toEqual({
      openCount: 8,
      urgentOpenCount: 2,
      diagnosisCount: 3,
      waitingPartsCount: 1,
    });
  });
});
