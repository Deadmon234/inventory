import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { AssignmentsService } from './assignments.service.js';

describe('AssignmentsService', () => {
  let service: AssignmentsService;
  const prisma = {
    assignment: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    equipment: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    employee: { findMany: vi.fn(), findFirst: vi.fn() },
    department: { findMany: vi.fn(), findFirst: vi.fn() },
    location: { findMany: vi.fn(), findFirst: vi.fn() },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AssignmentsService);
  });

  it('lists a paginated filtered assignment page', async () => {
    prisma.assignment.findMany.mockResolvedValue([
      { id: 'assignment-id', status: 'ACTIVE' },
    ]);
    prisma.assignment.count.mockResolvedValue(1);

    await expect(
      service.list({ page: 2, pageSize: 5, status: 'ACTIVE', q: 'ThinkPad' }),
    ).resolves.toEqual({
      items: [{ id: 'assignment-id', status: 'ACTIVE' }],
      page: 2,
      pageSize: 5,
      total: 1,
    });
    expect(prisma.assignment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
        where: expect.objectContaining({ status: 'ACTIVE' }),
      }),
    );
  });

  it('includes employee type in beneficiary options so the UI can select trainees', async () => {
    prisma.equipment.findMany.mockResolvedValue([]);
    prisma.employee.findMany.mockResolvedValue([
      {
        id: 'trainee-id',
        firstname: 'Awa',
        lastname: 'Diallo',
        type: 'STAGIAIRE',
      },
    ]);
    prisma.department.findMany.mockResolvedValue([]);
    prisma.location.findMany.mockResolvedValue([]);

    await expect(service.getFilters()).resolves.toEqual({
      equipments: [],
      employees: [
        {
          id: 'trainee-id',
          firstname: 'Awa',
          lastname: 'Diallo',
          type: 'STAGIAIRE',
        },
      ],
      departments: [],
      locations: [],
    });
    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'ACTIVE', deletedAt: null },
        select: { id: true, firstname: true, lastname: true, type: true },
      }),
    );
  });

  it('creates an employee assignment from the authenticated user', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
      operatingStatus: 'FUNCTIONAL',
      assignments: [],
    });
    prisma.employee.findFirst.mockResolvedValue({ id: 'employee-id' });
    prisma.assignment.create.mockResolvedValue({
      id: 'assignment-id',
      status: 'ACTIVE',
    });

    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          beneficiaryType: 'EMPLOYEE',
          employeeId: 'employee-id',
          assignedAt: '2026-11-27T08:00:00.000Z',
          comment: ' Affectation test ',
        },
        'user-id',
      ),
    ).resolves.toEqual({ id: 'assignment-id', status: 'ACTIVE' });

    expect(prisma.assignment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          equipmentId: 'equipment-id',
          employeeId: 'employee-id',
          departmentId: null,
          locationId: null,
          assignedById: 'user-id',
          status: 'ACTIVE',
          comment: 'Affectation test',
        }),
      }),
    );
  });

  it('refuses an equipment already assigned', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
      operatingStatus: 'FUNCTIONAL',
      assignments: [{ id: 'active-assignment' }],
    });

    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          beneficiaryType: 'LOCATION',
          locationId: 'location-id',
          assignedAt: '2026-11-27T08:00:00.000Z',
        },
        'user-id',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects inactive or unusable equipment', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
      operatingStatus: 'MAINTENANCE',
      assignments: [],
    });

    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          beneficiaryType: 'DEPARTMENT',
          departmentId: 'department-id',
          assignedAt: '2026-11-27T08:00:00.000Z',
        },
        'user-id',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown equipment', async () => {
    prisma.equipment.findFirst.mockResolvedValue(null);
    await expect(
      service.create(
        {
          equipmentId: 'equipment-id',
          beneficiaryType: 'EMPLOYEE',
          employeeId: 'employee-id',
          assignedAt: '2026-11-27T08:00:00.000Z',
        },
        'user-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns an active assignment and validates the date', async () => {
    prisma.assignment.findFirst.mockResolvedValue({
      id: 'assignment-id',
      status: 'ACTIVE',
      returnedAt: null,
      assignedAt: new Date('2026-11-20T08:00:00.000Z'),
    });
    prisma.assignment.update.mockResolvedValue({
      id: 'assignment-id',
      status: 'RETURNED',
    });

    await expect(
      service.returnAssignment('assignment-id', {
        returnedAt: '2026-11-27T08:00:00.000Z',
        comment: 'Restituée',
      }),
    ).resolves.toEqual({ id: 'assignment-id', status: 'RETURNED' });

    await expect(
      service.returnAssignment('assignment-id', {
        returnedAt: '2026-11-19T08:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns assignment summary counts', async () => {
    prisma.assignment.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(5);

    await expect(service.getSummary()).resolves.toEqual({
      totalCount: 12,
      activeCount: 7,
      returnedCount: 5,
    });
  });
});
