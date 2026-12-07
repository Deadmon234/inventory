var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
const ACTIVE_ASSIGNMENT_FILTER = {
    status: 'ACTIVE',
    returnedAt: null,
    deletedAt: null,
};
const EQUIPMENT_DETAIL_SELECT = {
    id: true,
    code: true,
    name: true,
    categoryId: true,
    brand: true,
    model: true,
    serialNumber: true,
    description: true,
    acquisitionDate: true,
    owner: true,
    acquisitionPrice: true,
    warrantyMonths: true,
    operatingStatus: true,
    administrativeStatus: true,
    departmentId: true,
    locationId: true,
    lastVerifiedAt: true,
    comment: true,
    characteristics: {
        select: { id: true, name: true, value: true },
        orderBy: { name: 'asc' },
    },
    category: { select: { id: true, name: true } },
    department: { select: { id: true, name: true } },
    location: { select: { id: true, name: true } },
};
let EquipmentsService = class EquipmentsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getById(id) {
        const equipment = await this.prisma.equipment.findFirst({
            where: { id, deletedAt: null },
            select: EQUIPMENT_DETAIL_SELECT,
        });
        if (!equipment) {
            throw new NotFoundException('Équipement introuvable.');
        }
        return equipment;
    }
    async create(dto) {
        await this.validateReferences(dto);
        try {
            const [{ value }] = await this.prisma.$queryRaw `
        SELECT nextval('equipment_inventory_code_seq') AS value
      `;
            return await this.prisma.equipment.create({
                data: {
                    code: `PEEX-${value.toString().padStart(5, '0')}`,
                    name: dto.name.trim(),
                    categoryId: dto.categoryId,
                    brand: dto.brand?.trim() || null,
                    model: dto.model?.trim() || null,
                    serialNumber: dto.serialNumber?.trim() || null,
                    description: dto.description?.trim() || null,
                    acquisitionDate: dto.acquisitionDate
                        ? new Date(dto.acquisitionDate)
                        : null,
                    owner: dto.owner?.trim() || null,
                    acquisitionPrice: dto.acquisitionPrice ?? null,
                    warrantyMonths: dto.warrantyMonths ?? null,
                    operatingStatus: dto.operatingStatus ?? 'FUNCTIONAL',
                    departmentId: dto.departmentId ?? null,
                    locationId: dto.locationId ?? null,
                    comment: dto.comment?.trim() || null,
                },
                select: EQUIPMENT_DETAIL_SELECT,
            });
        }
        catch (error) {
            this.throwPersistenceError(error);
        }
    }
    async update(id, dto, actorId) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        const current = await this.prisma.equipment.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                administrativeStatus: true,
                operatingStatus: true,
                categoryId: true,
                departmentId: true,
                locationId: true,
            },
        });
        if (!current) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (current.administrativeStatus === 'ARCHIVED') {
            throw new ConflictException('Un équipement archivé ne peut pas être modifié.');
        }
        await this.validateReferences(dto, current);
        const data = {};
        if (dto.code !== undefined)
            data.code = dto.code.trim();
        if (dto.name !== undefined)
            data.name = dto.name.trim();
        if (dto.categoryId !== undefined)
            data.categoryId = dto.categoryId;
        if (dto.brand !== undefined)
            data.brand = dto.brand?.trim() || null;
        if (dto.model !== undefined)
            data.model = dto.model?.trim() || null;
        if (dto.serialNumber !== undefined) {
            data.serialNumber = dto.serialNumber?.trim() || null;
        }
        if (dto.description !== undefined) {
            data.description = dto.description?.trim() || null;
        }
        if (dto.acquisitionDate !== undefined) {
            data.acquisitionDate = dto.acquisitionDate
                ? new Date(dto.acquisitionDate)
                : null;
        }
        if (dto.owner !== undefined) {
            data.owner = dto.owner?.trim() || null;
        }
        if (dto.acquisitionPrice !== undefined) {
            data.acquisitionPrice = dto.acquisitionPrice;
        }
        if (dto.warrantyMonths !== undefined) {
            data.warrantyMonths = dto.warrantyMonths;
        }
        if (dto.operatingStatus !== undefined) {
            data.operatingStatus = dto.operatingStatus;
        }
        if (dto.departmentId !== undefined)
            data.departmentId = dto.departmentId;
        if (dto.locationId !== undefined)
            data.locationId = dto.locationId;
        if (dto.comment !== undefined)
            data.comment = dto.comment?.trim() || null;
        try {
            return await this.prisma.$transaction(async (transaction) => {
                const updated = await transaction.equipment.update({
                    where: { id },
                    data,
                    select: EQUIPMENT_DETAIL_SELECT,
                });
                if (dto.operatingStatus !== undefined &&
                    dto.operatingStatus !== current.operatingStatus) {
                    await transaction.auditLog.create({
                        data: {
                            action: 'OPERATING_STATUS_MANUALLY_CHANGED',
                            entity: 'EQUIPMENT',
                            entityId: id,
                            userId: actorId ?? null,
                            changes: {
                                fromStatus: current.operatingStatus,
                                toStatus: dto.operatingStatus,
                            },
                        },
                    });
                }
                return updated;
            });
        }
        catch (error) {
            this.throwPersistenceError(error);
        }
    }
    async archive(id) {
        const current = await this.prisma.equipment.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                administrativeStatus: true,
                assignments: {
                    where: ACTIVE_ASSIGNMENT_FILTER,
                    select: { id: true },
                    take: 1,
                },
            },
        });
        if (!current) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (current.administrativeStatus === 'ARCHIVED') {
            return this.getById(id);
        }
        if (current.assignments.length > 0) {
            throw new ConflictException('Retournez l’équipement avant de pouvoir l’archiver.');
        }
        try {
            return await this.prisma.equipment.update({
                where: { id },
                data: { administrativeStatus: 'ARCHIVED' },
                select: EQUIPMENT_DETAIL_SELECT,
            });
        }
        catch (error) {
            this.throwPersistenceError(error);
        }
    }
    async updateCharacteristics(id, dto) {
        const current = await this.prisma.equipment.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, administrativeStatus: true },
        });
        if (!current) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (current.administrativeStatus === 'ARCHIVED') {
            throw new ConflictException('Un équipement archivé ne peut pas être modifié.');
        }
        const characteristics = dto.characteristics.map(({ name, value }) => ({
            name: name.trim(),
            value: value.trim(),
        }));
        const names = characteristics.map(({ name }) => name.toLowerCase());
        if (new Set(names).size !== names.length) {
            throw new BadRequestException('Chaque caractéristique doit avoir un nom unique.');
        }
        try {
            return await this.prisma.equipment.update({
                where: { id },
                data: {
                    characteristics: {
                        deleteMany: {},
                        create: characteristics,
                    },
                },
                select: EQUIPMENT_DETAIL_SELECT,
            });
        }
        catch (error) {
            const code = typeof error === 'object' && error !== null && 'code' in error
                ? error.code
                : undefined;
            if (code === 'P2002') {
                throw new BadRequestException('Chaque caractéristique doit avoir un nom unique.');
            }
            this.throwPersistenceError(error);
        }
    }
    async unarchive(id) {
        const current = await this.prisma.equipment.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, administrativeStatus: true },
        });
        if (!current) {
            throw new NotFoundException('Équipement introuvable.');
        }
        if (current.administrativeStatus !== 'ARCHIVED') {
            return this.getById(id);
        }
        try {
            return await this.prisma.equipment.update({
                where: { id },
                data: { administrativeStatus: 'ACTIVE' },
                select: EQUIPMENT_DETAIL_SELECT,
            });
        }
        catch (error) {
            this.throwPersistenceError(error);
        }
    }
    async list(query) {
        const where = this.buildWhere(query);
        const skip = (query.page - 1) * query.pageSize;
        const [rows, total] = await Promise.all([
            this.prisma.equipment.findMany({
                where,
                skip,
                take: query.pageSize,
                orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
                select: {
                    id: true,
                    code: true,
                    name: true,
                    brand: true,
                    model: true,
                    operatingStatus: true,
                    administrativeStatus: true,
                    lastVerifiedAt: true,
                    characteristics: { select: { id: true }, take: 1 },
                    category: { select: { id: true, name: true } },
                    location: { select: { id: true, name: true } },
                    assignments: {
                        where: ACTIVE_ASSIGNMENT_FILTER,
                        select: { id: true },
                        take: 1,
                    },
                },
            }),
            this.prisma.equipment.count({ where }),
        ]);
        return {
            items: rows.map((equipment) => ({
                id: equipment.id,
                code: equipment.code,
                name: equipment.name,
                brand: equipment.brand,
                model: equipment.model,
                operatingStatus: equipment.operatingStatus,
                administrativeStatus: equipment.administrativeStatus,
                lastVerifiedAt: equipment.lastVerifiedAt,
                hasCharacteristics: equipment.characteristics.length > 0,
                category: equipment.category,
                location: equipment.location,
                hasActiveAssignment: equipment.assignments.length > 0,
            })),
            page: query.page,
            pageSize: query.pageSize,
            total,
        };
    }
    async getFilters() {
        const [categories, departments, locations] = await Promise.all([
            this.prisma.category.findMany({
                where: { active: true, deletedAt: null },
                select: { id: true, name: true },
                orderBy: { name: 'asc' },
            }),
            this.prisma.department.findMany({
                where: { active: true, deletedAt: null },
                select: { id: true, name: true },
                orderBy: { name: 'asc' },
            }),
            this.prisma.location.findMany({
                where: { active: true, deletedAt: null },
                select: { id: true, name: true },
                orderBy: { name: 'asc' },
            }),
        ]);
        return { categories, departments, locations };
    }
    async getSummary() {
        const activeEquipment = {
            administrativeStatus: 'ACTIVE',
            deletedAt: null,
        };
        const [equipmentCount, availableCount, assignedCount, maintenanceCount, outOfServiceCount] = await Promise.all([
            this.prisma.equipment.count({ where: activeEquipment }),
            this.prisma.equipment.count({
                where: {
                    ...activeEquipment,
                    operatingStatus: 'FUNCTIONAL',
                    assignments: { none: ACTIVE_ASSIGNMENT_FILTER },
                },
            }),
            this.prisma.equipment.count({
                where: {
                    ...activeEquipment,
                    assignments: { some: ACTIVE_ASSIGNMENT_FILTER },
                },
            }),
            this.prisma.equipment.count({
                where: { ...activeEquipment, operatingStatus: 'MAINTENANCE' },
            }),
            this.prisma.equipment.count({
                where: {
                    ...activeEquipment,
                    operatingStatus: { in: ['DEFECTIVE', 'OUT_OF_SERVICE'] },
                },
            }),
        ]);
        return {
            equipmentCount,
            availableCount,
            assignedCount,
            maintenanceCount,
            outOfServiceCount,
        };
    }
    buildWhere(query) {
        const where = {
            administrativeStatus: query.administrativeStatus ?? 'ACTIVE',
            deletedAt: null,
        };
        if (query.categoryId) {
            where.categoryId = query.categoryId;
        }
        if (query.locationId) {
            where.locationId = query.locationId;
        }
        if (query.operatingStatus) {
            where.operatingStatus = query.operatingStatus;
        }
        if (query.q?.trim()) {
            const search = query.q.trim();
            where.OR = [
                { code: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
                { brand: { contains: search, mode: 'insensitive' } },
                { model: { contains: search, mode: 'insensitive' } },
                { serialNumber: { contains: search, mode: 'insensitive' } },
            ];
        }
        switch (query.availability) {
            case 'AVAILABLE':
                where.operatingStatus = 'FUNCTIONAL';
                where.assignments = { none: ACTIVE_ASSIGNMENT_FILTER };
                break;
            case 'ASSIGNED':
                where.assignments = { some: ACTIVE_ASSIGNMENT_FILTER };
                break;
            case 'MAINTENANCE':
                where.operatingStatus = 'MAINTENANCE';
                break;
            case 'OUT_OF_SERVICE':
                where.operatingStatus = { in: ['DEFECTIVE', 'OUT_OF_SERVICE'] };
                break;
        }
        return where;
    }
    async validateReferences(dto, current) {
        if (dto.categoryId && dto.categoryId !== current?.categoryId) {
            const category = await this.prisma.category.findFirst({
                where: { id: dto.categoryId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!category) {
                throw new BadRequestException('La catégorie sélectionnée est inactive ou introuvable.');
            }
        }
        if (dto.departmentId && dto.departmentId !== current?.departmentId) {
            const department = await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!department) {
                throw new BadRequestException('Le département sélectionné est inactif ou introuvable.');
            }
        }
        if (dto.locationId && dto.locationId !== current?.locationId) {
            const location = await this.prisma.location.findFirst({
                where: { id: dto.locationId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!location) {
                throw new BadRequestException('L’emplacement sélectionné est inactif ou introuvable.');
            }
        }
    }
    throwPersistenceError(error) {
        const code = typeof error === 'object' && error !== null && 'code' in error
            ? error.code
            : undefined;
        if (code === 'P2002') {
            throw new ConflictException('Un équipement utilise déjà ce code.');
        }
        if (code === 'P2003') {
            throw new BadRequestException('Une catégorie, un département ou un emplacement sélectionné est introuvable.');
        }
        if (code === 'P2025') {
            throw new NotFoundException('Équipement introuvable.');
        }
        throw error;
    }
};
EquipmentsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], EquipmentsService);
export { EquipmentsService };
//# sourceMappingURL=equipments.service.js.map