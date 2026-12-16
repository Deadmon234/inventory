var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
let DashboardService = class DashboardService {
    prisma;
    notifications;
    constructor(prisma, notifications) {
        this.prisma = prisma;
        this.notifications = notifications;
    }
    async getSummary(userId) {
        await this.notifications.ensureOverdueReminders();
        const [equipmentCount, availableCount, assignedCount, maintenanceCount, defectiveCount, openIncidentCount, overdueMaintenanceCount, unreadNotificationCount, recentEquipments, recentAssignments, recentIncidents, recentMaintenance,] = await Promise.all([
            this.prisma.equipment.count({
                where: { administrativeStatus: 'ACTIVE', deletedAt: null },
            }),
            this.prisma.equipment.count({
                where: {
                    administrativeStatus: 'ACTIVE',
                    operatingStatus: 'FUNCTIONAL',
                    deletedAt: null,
                    assignments: {
                        none: { status: 'ACTIVE', returnedAt: null, deletedAt: null },
                    },
                },
            }),
            this.prisma.assignment.count({
                where: { status: 'ACTIVE', returnedAt: null, deletedAt: null },
            }),
            this.prisma.equipment.count({
                where: {
                    administrativeStatus: 'ACTIVE',
                    operatingStatus: 'MAINTENANCE',
                    deletedAt: null,
                },
            }),
            this.prisma.equipment.count({
                where: {
                    administrativeStatus: 'ACTIVE',
                    operatingStatus: { in: ['DEFECTIVE', 'OUT_OF_SERVICE'] },
                    deletedAt: null,
                },
            }),
            this.prisma.incident.count({
                where: {
                    status: { notIn: ['RESOLVED', 'CLOSED'] },
                    deletedAt: null,
                },
            }),
            this.prisma.maintenanceRecord.count({
                where: {
                    status: 'PLANNED',
                    plannedAt: { lt: new Date() },
                    deletedAt: null,
                },
            }),
            this.prisma.notification.count({
                where: {
                    userId,
                    readAt: null,
                    archivedAt: null,
                    deletedAt: null,
                },
            }),
            this.prisma.equipment.findMany({
                where: { administrativeStatus: 'ACTIVE', deletedAt: null },
                take: 4,
                orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    code: true,
                    name: true,
                    brand: true,
                    model: true,
                    operatingStatus: true,
                    updatedAt: true,
                    category: { select: { name: true } },
                    location: { select: { name: true } },
                    assignments: {
                        where: {
                            status: 'ACTIVE',
                            returnedAt: null,
                            deletedAt: null,
                        },
                        take: 1,
                        select: { id: true },
                    },
                },
            }),
            this.prisma.assignment.findMany({
                where: { deletedAt: null },
                take: 4,
                orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    createdAt: true,
                    equipment: { select: { code: true, name: true } },
                    employee: { select: { firstname: true, lastname: true } },
                    department: { select: { name: true } },
                    location: { select: { name: true } },
                },
            }),
            this.prisma.incident.findMany({
                where: { deletedAt: null },
                take: 4,
                orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    reference: true,
                    problemType: true,
                    createdAt: true,
                    equipment: { select: { code: true, name: true } },
                },
            }),
            this.prisma.maintenanceRecord.findMany({
                where: { deletedAt: null },
                take: 4,
                orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    reference: true,
                    interventionType: true,
                    status: true,
                    createdAt: true,
                    equipment: { select: { code: true, name: true } },
                },
            }),
        ]);
        const activities = [
            ...recentAssignments.map((item) => ({
                id: `assignment-${item.id}`,
                kind: 'AFFECTATION',
                title: 'Nouvelle affectation',
                description: `${item.equipment.code} · ${item.employee ? `${item.employee.firstname} ${item.employee.lastname}` : item.department?.name ?? item.location?.name ?? 'Bénéficiaire'}`,
                occurredAt: item.createdAt,
            })),
            ...recentIncidents.map((item) => ({
                id: `incident-${item.id}`,
                kind: 'INCIDENT',
                title: `Incident ${item.reference}`,
                description: `${item.equipment.code} · ${item.problemType}`,
                occurredAt: item.createdAt,
            })),
            ...recentMaintenance.map((item) => ({
                id: `maintenance-${item.id}`,
                kind: 'MAINTENANCE',
                title: `Intervention ${item.reference}`,
                description: `${item.equipment.code} · ${item.interventionType} · ${item.status}`,
                occurredAt: item.createdAt,
            })),
        ]
            .sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime())
            .slice(0, 6)
            .map((item) => ({ ...item, occurredAt: item.occurredAt.toISOString() }));
        return {
            equipmentCount,
            availableCount,
            assignedCount,
            maintenanceCount,
            defectiveCount,
            openIncidentCount,
            overdueMaintenanceCount,
            unreadNotificationCount,
            recentEquipments: recentEquipments.map((item) => ({
                ...item,
                hasActiveAssignment: item.assignments.length > 0,
                assignments: undefined,
            })),
            recentActivities: activities,
        };
    }
};
DashboardService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        NotificationsService])
], DashboardService);
export { DashboardService };
//# sourceMappingURL=dashboard.service.js.map