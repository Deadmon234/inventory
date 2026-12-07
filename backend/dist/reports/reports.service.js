var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
function countsBy(values, allValues) {
    const counts = new Map();
    for (const value of values)
        counts.set(value, (counts.get(value) ?? 0) + 1);
    return allValues.map((status) => ({ status, count: counts.get(status) ?? 0 }));
}
function asCountGroups(groups, key) {
    return groups.map((group) => ({
        id: group[key],
        count: group._count._all,
    }));
}
let ReportsService = class ReportsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getFilters() {
        const [categories, departments, locations] = await Promise.all([
            this.prisma.category.findMany({
                where: { active: true, deletedAt: null },
                orderBy: { name: 'asc' },
                select: { id: true, name: true },
            }),
            this.prisma.department.findMany({
                where: { active: true, deletedAt: null },
                orderBy: { name: 'asc' },
                select: { id: true, name: true },
            }),
            this.prisma.location.findMany({
                where: { active: true, deletedAt: null },
                orderBy: { name: 'asc' },
                select: { id: true, name: true },
            }),
        ]);
        return { categories, departments, locations };
    }
    async get(filters) {
        const from = filters.from ? new Date(filters.from) : undefined;
        const to = filters.to ? new Date(filters.to) : undefined;
        if (from && to && from > to) {
            throw new BadRequestException('La date de début doit précéder ou égaler la date de fin.');
        }
        const dateRange = this.dateRange(filters.from, filters.to);
        const equipmentWhere = {
            administrativeStatus: 'ACTIVE',
            deletedAt: null,
        };
        if (filters.departmentId)
            equipmentWhere.departmentId = filters.departmentId;
        if (filters.locationId)
            equipmentWhere.locationId = filters.locationId;
        if (filters.categoryId)
            equipmentWhere.categoryId = filters.categoryId;
        const equipmentRelationFilter = {
            departmentId: filters.departmentId,
            locationId: filters.locationId,
            categoryId: filters.categoryId,
            administrativeStatus: 'ACTIVE',
            deletedAt: null,
        };
        const incidentWhere = {
            equipment: equipmentRelationFilter,
            deletedAt: null,
        };
        if (dateRange)
            incidentWhere.reportedAt = dateRange;
        const maintenanceWhere = {
            equipment: equipmentRelationFilter,
            deletedAt: null,
        };
        if (dateRange)
            maintenanceWhere.plannedAt = dateRange;
        const assignmentWhere = {
            equipment: equipmentRelationFilter,
            deletedAt: null,
        };
        if (dateRange)
            assignmentWhere.assignedAt = dateRange;
        const [equipments, incidents, maintenanceRecords, assignmentStatuses, assignmentBeneficiaries,] = await Promise.all([
            this.prisma.equipment.findMany({
                where: equipmentWhere,
                select: {
                    operatingStatus: true,
                    department: { select: { id: true, name: true } },
                    location: { select: { id: true, name: true } },
                    category: { select: { id: true, name: true } },
                    assignments: {
                        where: {
                            status: 'ACTIVE',
                            returnedAt: null,
                            deletedAt: null,
                        },
                        select: { id: true },
                        take: 1,
                    },
                },
            }),
            this.prisma.incident.findMany({
                where: incidentWhere,
                select: {
                    status: true,
                    priority: true,
                    reportedAt: true,
                    updatedAt: true,
                    equipment: { select: { id: true, code: true, name: true } },
                },
            }),
            this.prisma.maintenanceRecord.findMany({
                where: maintenanceWhere,
                select: {
                    status: true,
                    result: true,
                    plannedAt: true,
                    startedAt: true,
                    endedAt: true,
                    repairCost: true,
                },
            }),
            this.prisma.assignment.groupBy({
                by: ['status'],
                where: assignmentWhere,
                _count: { _all: true },
            }),
            this.prisma.assignment.groupBy({
                by: ['beneficiaryType'],
                where: assignmentWhere,
                _count: { _all: true },
            }),
        ]);
        const equipmentStatuses = countsBy(equipments.map(({ operatingStatus }) => operatingStatus), ['FUNCTIONAL', 'DEFECTIVE', 'MAINTENANCE', 'OUT_OF_SERVICE']);
        const equipmentAvailability = {
            available: equipments.filter(({ operatingStatus, assignments }) => operatingStatus === 'FUNCTIONAL' && assignments.length === 0).length,
            assigned: equipments.filter(({ assignments }) => assignments.length > 0)
                .length,
            maintenance: equipments.filter(({ operatingStatus }) => operatingStatus === 'MAINTENANCE').length,
            outOfService: equipments.filter(({ operatingStatus }) => operatingStatus === 'OUT_OF_SERVICE').length,
            defective: equipments.filter(({ operatingStatus }) => operatingStatus === 'DEFECTIVE').length,
        };
        const equipmentByDepartment = this.groupEquipment(equipments, ({ department }) => department);
        const equipmentByLocation = this.groupEquipment(equipments, ({ location }) => location);
        const equipmentByCategory = this.groupEquipment(equipments, ({ category }) => category);
        const resolved = incidents.filter(({ status }) => status === 'RESOLVED' || status === 'CLOSED');
        const averageResolutionHours = resolved.length === 0
            ? null
            : resolved.reduce((total, incident) => total +
                (incident.updatedAt.getTime() - incident.reportedAt.getTime()) /
                    3_600_000, 0) / resolved.length;
        const topIncidentEquipments = new Map();
        for (const incident of incidents) {
            const current = topIncidentEquipments.get(incident.equipment.id);
            if (current)
                current.count += 1;
            else {
                topIncidentEquipments.set(incident.equipment.id, {
                    id: incident.equipment.id,
                    code: incident.equipment.code,
                    name: incident.equipment.name,
                    count: 1,
                });
            }
        }
        const maintenanceCompleted = maintenanceRecords.filter(({ status }) => status === 'COMPLETED');
        const completedDurations = maintenanceCompleted.flatMap((record) => record.startedAt && record.endedAt
            ? [(record.endedAt.getTime() - record.startedAt.getTime()) / 3_600_000]
            : []);
        const now = new Date();
        return {
            filters: {
                from: filters.from ?? null,
                to: filters.to ?? null,
                departmentId: filters.departmentId ?? null,
                locationId: filters.locationId ?? null,
                categoryId: filters.categoryId ?? null,
            },
            equipment: {
                total: equipments.length,
                byOperatingStatus: equipmentStatuses,
                availability: equipmentAvailability,
                byDepartment: equipmentByDepartment,
                byLocation: equipmentByLocation,
                byCategory: equipmentByCategory,
            },
            incidents: {
                total: incidents.length,
                byStatus: countsBy(incidents.map(({ status }) => status), ['NEW', 'DIAGNOSIS', 'WAITING_PARTS', 'RESOLVED', 'CLOSED']),
                byPriority: countsBy(incidents.map(({ priority }) => priority), ['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
                averageResolutionHours: averageResolutionHours === null
                    ? null
                    : Number(averageResolutionHours.toFixed(1)),
                topEquipments: [...topIncidentEquipments.values()]
                    .sort((left, right) => right.count - left.count)
                    .slice(0, 10),
            },
            maintenance: {
                total: maintenanceRecords.length,
                byStatus: countsBy(maintenanceRecords.map(({ status }) => status), ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
                overdueCount: maintenanceRecords.filter(({ status, plannedAt }) => status === 'PLANNED' && plannedAt !== null && plannedAt < now).length,
                completedCost: Number(maintenanceCompleted.reduce((total, record) => total + Number(record.repairCost ?? 0), 0).toFixed(2)),
                averageDurationHours: completedDurations.length === 0
                    ? null
                    : Number((completedDurations.reduce((total, duration) => total + duration, 0) / completedDurations.length).toFixed(1)),
            },
            assignments: {
                total: assignmentStatuses.reduce((total, group) => total + group._count._all, 0),
                byStatus: asCountGroups(assignmentStatuses, 'status'),
                byBeneficiary: asCountGroups(assignmentBeneficiaries, 'beneficiaryType'),
            },
        };
    }
    dateRange(from, to) {
        if (!from && !to)
            return undefined;
        const range = {};
        if (from)
            range.gte = new Date(from);
        if (to) {
            const inclusiveEnd = new Date(to);
            if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
                inclusiveEnd.setUTCDate(inclusiveEnd.getUTCDate() + 1);
                range.lt = inclusiveEnd;
            }
            else {
                range.lte = inclusiveEnd;
            }
        }
        return range;
    }
    groupEquipment(equipments, getReference) {
        const groups = new Map();
        for (const equipment of equipments) {
            const reference = getReference(equipment);
            if (!reference)
                continue;
            const current = groups.get(reference.id);
            if (current)
                current.count += 1;
            else
                groups.set(reference.id, { ...reference, count: 1 });
        }
        return [...groups.values()].sort((left, right) => left.name.localeCompare(right.name));
    }
};
ReportsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ReportsService);
export { ReportsService };
//# sourceMappingURL=reports.service.js.map