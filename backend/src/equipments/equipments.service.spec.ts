import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EquipmentsService } from './equipments.service.js';

describe('EquipmentsService', () => {
  let service: EquipmentsService;
  const prisma = {
    equipment: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    auditLog: { create: vi.fn() },
    $queryRaw: vi.fn(),
    category: { findMany: vi.fn(), findFirst: vi.fn() },
    department: { findMany: vi.fn(), findFirst: vi.fn() },
    location: { findMany: vi.fn(), findFirst: vi.fn() },
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EquipmentsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<EquipmentsService>(EquipmentsService);
  });

  it('returns a paginated active equipment list and assignment state', async () => {
    prisma.equipment.findMany.mockResolvedValue([
      {
        id: 'equipment-id',
        code: 'PEEX-00482',
        name: 'ThinkPad T14',
        brand: 'Lenovo',
        model: 'T14',
        operatingStatus: 'FUNCTIONAL',
        administrativeStatus: 'ACTIVE',
        lastVerifiedAt: null,
        characteristics: [],
        category: { id: 'category-id', name: 'Ordinateur portable' },
        location: null,
        assignments: [{ id: 'assignment-id' }],
      },
    ]);
    prisma.equipment.count.mockResolvedValue(1);

    await expect(
      service.list({ page: 2, pageSize: 5, q: 'ThinkPad' }),
    ).resolves.toEqual({
      items: [
        {
          id: 'equipment-id',
          code: 'PEEX-00482',
          name: 'ThinkPad T14',
          brand: 'Lenovo',
          model: 'T14',
          operatingStatus: 'FUNCTIONAL',
          administrativeStatus: 'ACTIVE',
          lastVerifiedAt: null,
          hasCharacteristics: false,
          category: { id: 'category-id', name: 'Ordinateur portable' },
          location: null,
          hasActiveAssignment: true,
        },
      ],
      page: 2,
      pageSize: 5,
      total: 1,
    });

    expect(prisma.equipment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
        where: expect.objectContaining({
          administrativeStatus: 'ACTIVE',
          OR: expect.arrayContaining([
            { name: { contains: 'ThinkPad', mode: 'insensitive' } },
          ]),
        }),
      }),
    );
    expect(prisma.equipment.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ administrativeStatus: 'ACTIVE' }),
    });
  });

  it('filters availability by operational status and active assignment', async () => {
    prisma.equipment.findMany.mockResolvedValue([]);
    prisma.equipment.count.mockResolvedValue(0);

    await service.list({
      page: 1,
      pageSize: 20,
      availability: 'AVAILABLE',
    });

    expect(prisma.equipment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          administrativeStatus: 'ACTIVE',
          operatingStatus: 'FUNCTIONAL',
          deletedAt: null,
          assignments: {
            none: {
              status: 'ACTIVE',
              returnedAt: null,
              deletedAt: null,
            },
          },
        },
      }),
    );
  });

  it('returns available active categories and locations for the UI filters', async () => {
    prisma.category.findMany.mockResolvedValue([{ id: 'category-id', name: 'Écran' }]);
    prisma.department.findMany.mockResolvedValue([
      { id: 'department-id', name: 'Finance' },
    ]);
    prisma.location.findMany.mockResolvedValue([{ id: 'location-id', name: 'Stock central' }]);

    await expect(service.getFilters()).resolves.toEqual({
      categories: [{ id: 'category-id', name: 'Écran' }],
      departments: [{ id: 'department-id', name: 'Finance' }],
      locations: [{ id: 'location-id', name: 'Stock central' }],
    });
  });

  it('calculates summary counts from active equipment and assignments', async () => {
    prisma.equipment.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1);

    await expect(service.getSummary()).resolves.toEqual({
      equipmentCount: 12,
      availableCount: 6,
      assignedCount: 4,
      maintenanceCount: 1,
      outOfServiceCount: 1,
    });
    expect(prisma.equipment.count).toHaveBeenNthCalledWith(2, {
      where: {
        administrativeStatus: 'ACTIVE',
        operatingStatus: 'FUNCTIONAL',
        deletedAt: null,
        assignments: {
          none: {
            status: 'ACTIVE',
            returnedAt: null,
            deletedAt: null,
          },
        },
      },
    });
  });

  it('creates an equipment with normalized fields and a default operating status', async () => {
    prisma.category.findFirst.mockResolvedValue({ id: 'category-id' });
    prisma.$queryRaw.mockResolvedValue([{ value: 482n }]);
    prisma.equipment.create.mockResolvedValue({
      id: 'equipment-id',
      code: 'PEEX-00482',
    });

    await expect(
      service.create({
        name: ' Écran ',
        categoryId: 'category-id',
        brand: ' Dell ',
        owner: ' PEEX ',
        acquisitionPrice: 125.5,
      }),
    ).resolves.toEqual({ id: 'equipment-id', code: 'PEEX-00482' });

    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
    expect(prisma.category.findFirst).toHaveBeenCalledWith({
      where: { id: 'category-id', active: true, deletedAt: null },
      select: { id: true },
    });
    expect(prisma.equipment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: 'PEEX-00482',
          name: 'Écran',
          categoryId: 'category-id',
          brand: 'Dell',
          owner: 'PEEX',
          operatingStatus: 'FUNCTIONAL',
        }),
      }),
    );
  });

  it('updates only supplied equipment fields', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
      operatingStatus: 'FUNCTIONAL',
      categoryId: 'category-id',
      departmentId: null,
      locationId: null,
    });
    prisma.equipment.update.mockResolvedValue({
      id: 'equipment-id',
      name: 'Écran remplacé',
    });

    await service.update('equipment-id', { name: 'Écran remplacé' });

    expect(prisma.equipment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'equipment-id' },
        data: { name: 'Écran remplacé' },
      }),
    );
  });

  it('replaces equipment characteristics and returns the detailed record', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });
    prisma.equipment.update.mockResolvedValue({
      id: 'equipment-id',
      characteristics: [{ id: 'characteristic-id', name: 'RAM', value: '16 Go' }],
    });

    await expect(
      service.updateCharacteristics('equipment-id', {
        characteristics: [{ name: ' RAM ', value: ' 16 Go ' }],
      }),
    ).resolves.toEqual({
      id: 'equipment-id',
      characteristics: [{ id: 'characteristic-id', name: 'RAM', value: '16 Go' }],
    });
    expect(prisma.equipment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'equipment-id' },
        data: {
          characteristics: {
            deleteMany: {},
            create: [{ name: 'RAM', value: '16 Go' }],
          },
        },
      }),
    );
  });

  it('rejects duplicate characteristic names without writing them', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });

    await expect(
      service.updateCharacteristics('equipment-id', {
        characteristics: [
          { name: 'RAM', value: '8 Go' },
          { name: ' ram ', value: '16 Go' },
        ],
      }),
    ).rejects.toThrow('Chaque caractéristique doit avoir un nom unique.');
    expect(prisma.equipment.update).not.toHaveBeenCalled();
  });

  it('refuses to archive equipment with an active assignment', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
      assignments: [{ id: 'assignment-id' }],
    });

    await expect(service.archive('equipment-id')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.equipment.update).not.toHaveBeenCalled();
  });

  it('restores an archived equipment to the active inventory', async () => {
    prisma.equipment.findFirst.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ARCHIVED',
    });
    prisma.equipment.update.mockResolvedValue({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });

    await expect(service.unarchive('equipment-id')).resolves.toEqual({
      id: 'equipment-id',
      administrativeStatus: 'ACTIVE',
    });
    expect(prisma.equipment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'equipment-id' },
        data: { administrativeStatus: 'ACTIVE' },
      }),
    );
  });

  it('does not change equipment that is already active when restoring', async () => {
    prisma.equipment.findFirst
      .mockResolvedValueOnce({
        id: 'equipment-id',
        administrativeStatus: 'ACTIVE',
      })
      .mockResolvedValueOnce({
        id: 'equipment-id',
        code: 'EQ-100',
      });

    await expect(service.unarchive('equipment-id')).resolves.toEqual({
      id: 'equipment-id',
      code: 'EQ-100',
    });
    expect(prisma.equipment.update).not.toHaveBeenCalled();
  });
});
