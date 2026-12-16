import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  let service: DashboardService;
  const prisma = {
    equipment: { count: vi.fn(), findMany: vi.fn() },
    assignment: { count: vi.fn(), findMany: vi.fn() },
    incident: { count: vi.fn(), findMany: vi.fn() },
    maintenanceRecord: { count: vi.fn(), findMany: vi.fn() },
    notification: { count: vi.fn() },
  };
  const notifications = { ensureOverdueReminders: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    notifications.ensureOverdueReminders.mockResolvedValue(undefined);
    prisma.equipment.count.mockResolvedValue(0);
    prisma.assignment.count.mockResolvedValue(0);
    prisma.incident.count.mockResolvedValue(0);
    prisma.maintenanceRecord.count.mockResolvedValue(0);
    prisma.notification.count.mockResolvedValue(0);
    prisma.equipment.findMany.mockResolvedValue([]);
    prisma.assignment.findMany.mockResolvedValue([]);
    prisma.incident.findMany.mockResolvedValue([]);
    prisma.maintenanceRecord.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notifications },
      ],
    }).compile();
    service = module.get(DashboardService);
  });

  it('returns overdue maintenance and the current user unread notification count', async () => {
    prisma.maintenanceRecord.count.mockResolvedValue(3);
    prisma.notification.count.mockResolvedValue(2);

    const summary = await service.getSummary('user-id');

    expect(summary.overdueMaintenanceCount).toBe(3);
    expect(summary.unreadNotificationCount).toBe(2);
    expect(notifications.ensureOverdueReminders).toHaveBeenCalledTimes(1);
    expect(prisma.maintenanceRecord.count).toHaveBeenCalledWith({
      where: {
        status: 'PLANNED',
        deletedAt: null,
        plannedAt: { lt: expect.any(Date) },
      },
    });
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: {
        userId: 'user-id',
        readAt: null,
        archivedAt: null,
        deletedAt: null,
      },
    });
  });
});
