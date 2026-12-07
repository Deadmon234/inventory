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
const ASSIGNMENT_SELECT = {
    id: true,
    equipmentId: true,
    beneficiaryType: true,
    employeeId: true,
    departmentId: true,
    locationId: true,
    assignedAt: true,
    returnedAt: true,
    status: true,
    comment: true,
    equipment: {
        select: { id: true, code: true, name: true, brand: true, model: true },
    },
    employee: {
        select: {
            id: true,
            firstname: true,
            lastname: true,
            type: true,
            department: { select: { id: true, name: true } },
        },
    },
    department: { select: { id: true, name: true } },
    location: { select: { id: true, name: true } },
    assignedBy: { select: { id: true, email: true } },
};
let AssignmentsService = class AssignmentsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(query) {
        const where = { deletedAt: null };
        if (query.status)
            where.status = query.status;
        if (query.equipmentId)
            where.equipmentId = query.equipmentId;
        if (query.q?.trim()) {
            const q = query.q.trim();
            where.OR = [
                { equipment: { code: { contains: q, mode: 'insensitive' } } },
                { equipment: { name: { contains: q, mode: 'insensitive' } } },
                { employee: { firstname: { contains: q, mode: 'insensitive' } } },
                { employee: { lastname: { contains: q, mode: 'insensitive' } } },
                { department: { name: { contains: q, mode: 'insensitive' } } },
                { location: { name: { contains: q, mode: 'insensitive' } } },
            ];
        }
        const skip = (query.page - 1) * query.pageSize;
        const [items, total] = await Promise.all([
            this.prisma.assignment.findMany({
                where,
                skip,
                take: query.pageSize,
                orderBy: [{ assignedAt: 'desc' }, { id: 'asc' }],
                select: ASSIGNMENT_SELECT,
            }),
            this.prisma.assignment.count({ where }),
        ]);
        return { items, page: query.page, pageSize: query.pageSize, total };
    }
    async getFilters() {
        const [equipments, employees, departments, locations] = await Promise.all([
            this.prisma.equipment.findMany({
                where: {
                    administrativeStatus: 'ACTIVE',
                    operatingStatus: 'FUNCTIONAL',
                    deletedAt: null,
                },
                orderBy: { name: 'asc' },
                select: { id: true, code: true, name: true },
            }),
            this.prisma.employee.findMany({
                where: { status: 'ACTIVE', deletedAt: null },
                orderBy: [{ lastname: 'asc' }, { firstname: 'asc' }],
                select: { id: true, firstname: true, lastname: true, type: true },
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
        return { equipments, employees, departments, locations };
    }
    async getSummary() {
        const [total, active, returned] = await Promise.all([
            this.prisma.assignment.count({ where: { deletedAt: null } }),
            this.prisma.assignment.count({
                where: { status: 'ACTIVE', returnedAt: null, deletedAt: null },
            }),
            this.prisma.assignment.count({
                where: { status: 'RETURNED', deletedAt: null },
            }),
        ]);
        return { totalCount: total, activeCount: active, returnedCount: returned };
    }
    async create(dto, assignedById) {
        const equipment = await this.prisma.equipment.findFirst({
            where: { id: dto.equipmentId, deletedAt: null },
            select: {
                id: true,
                administrativeStatus: true,
                operatingStatus: true,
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
        });
        if (!equipment)
            throw new NotFoundException('Équipement introuvable.');
        if (equipment.administrativeStatus !== 'ACTIVE') {
            throw new BadRequestException('Seuls les équipements actifs peuvent être affectés.');
        }
        if (equipment.operatingStatus !== 'FUNCTIONAL') {
            throw new BadRequestException('Seuls les équipements fonctionnels peuvent être affectés.');
        }
        if (equipment.assignments.length > 0) {
            throw new ConflictException('Cet équipement possède déjà une affectation active.');
        }
        await this.validateBeneficiary(dto);
        try {
            return await this.prisma.assignment.create({
                data: {
                    equipmentId: dto.equipmentId,
                    beneficiaryType: dto.beneficiaryType,
                    employeeId: dto.beneficiaryType === 'EMPLOYEE' ? dto.employeeId : null,
                    departmentId: dto.beneficiaryType === 'DEPARTMENT' ? dto.departmentId : null,
                    locationId: dto.beneficiaryType === 'LOCATION' ? dto.locationId : null,
                    assignedAt: new Date(dto.assignedAt),
                    assignedById,
                    status: 'ACTIVE',
                    comment: dto.comment?.trim() || null,
                },
                select: ASSIGNMENT_SELECT,
            });
        }
        catch (error) {
            if (error instanceof Error &&
                'code' in error &&
                error.code === 'P2002') {
                throw new ConflictException('Cet équipement possède déjà une affectation active.');
            }
            throw error;
        }
    }
    async returnAssignment(id, dto) {
        const current = await this.prisma.assignment.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, status: true, returnedAt: true, assignedAt: true },
        });
        if (!current)
            throw new NotFoundException('Affectation introuvable.');
        if (current.status !== 'ACTIVE' || current.returnedAt) {
            throw new ConflictException('Cette affectation n’est pas active.');
        }
        const returnedAt = new Date(dto.returnedAt);
        if (returnedAt < current.assignedAt) {
            throw new BadRequestException('La date de restitution précède la date d’affectation.');
        }
        return this.prisma.assignment.update({
            where: { id, deletedAt: null },
            data: {
                returnedAt,
                status: 'RETURNED',
                comment: dto.comment?.trim() || undefined,
            },
            select: ASSIGNMENT_SELECT,
        });
    }
    async validateBeneficiary(dto) {
        if (dto.beneficiaryType === 'EMPLOYEE') {
            if (!dto.employeeId)
                throw new BadRequestException('L’employé bénéficiaire est requis.');
            const employee = await this.prisma.employee.findFirst({
                where: { id: dto.employeeId, status: 'ACTIVE', deletedAt: null },
                select: { id: true },
            });
            if (!employee)
                throw new BadRequestException('Employé invalide ou inactif.');
        }
        else if (dto.beneficiaryType === 'DEPARTMENT') {
            if (!dto.departmentId)
                throw new BadRequestException('Le département bénéficiaire est requis.');
            const department = await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!department)
                throw new BadRequestException('Département invalide ou inactif.');
        }
        else {
            if (!dto.locationId)
                throw new BadRequestException('L’emplacement bénéficiaire est requis.');
            const location = await this.prisma.location.findFirst({
                where: { id: dto.locationId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!location)
                throw new BadRequestException('Emplacement invalide ou inactif.');
        }
    }
};
AssignmentsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], AssignmentsService);
export { AssignmentsService };
//# sourceMappingURL=assignments.service.js.map