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
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
let ReferencesService = class ReferencesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list() {
        const [categories, departments, locations, employees] = await Promise.all([
            this.prisma.category.findMany({
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
            }),
            this.prisma.department.findMany({
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
            }),
            this.prisma.location.findMany({
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
                include: { parent: { select: { id: true, name: true } } },
            }),
            this.prisma.employee.findMany({
                orderBy: [{ lastname: 'asc' }, { firstname: 'asc' }],
                include: { department: { select: { id: true, name: true } } },
            }),
        ]);
        return { categories, departments, locations, employees };
    }
    createCategory(dto) {
        return this.createWithUniqueCode(() => this.prisma.category.create({
            data: {
                code: dto.code.trim().toUpperCase(),
                name: dto.name.trim(),
                description: dto.description?.trim() || null,
            },
        }), 'Une catégorie utilise déjà ce code.');
    }
    createDepartment(dto) {
        return this.createWithUniqueCode(() => this.prisma.department.create({
            data: {
                code: dto.code.trim().toUpperCase(),
                name: dto.name.trim(),
                description: dto.description?.trim() || null,
            },
        }), 'Un département utilise déjà ce code.');
    }
    async createLocation(dto) {
        if (dto.parentId) {
            const parent = await this.prisma.location.findFirst({
                where: { id: dto.parentId, active: true },
                select: { id: true },
            });
            if (!parent) {
                throw new BadRequestException('L’emplacement parent est introuvable ou inactif.');
            }
        }
        return this.createWithUniqueCode(() => this.prisma.location.create({
            data: {
                code: dto.code.trim().toUpperCase(),
                name: dto.name.trim(),
                description: dto.description?.trim() || null,
                parentId: dto.parentId ?? null,
            },
            include: { parent: { select: { id: true, name: true } } },
        }), 'Un emplacement utilise déjà ce code.');
    }
    async createEmployee(dto) {
        if (dto.departmentId) {
            const department = await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true },
                select: { id: true },
            });
            if (!department) {
                throw new BadRequestException('Le département est introuvable ou inactif.');
            }
        }
        return this.createWithUniqueCode(() => this.prisma.employee.create({
            data: {
                matricule: dto.matricule.trim().toUpperCase(),
                firstname: dto.firstname.trim(),
                lastname: dto.lastname.trim(),
                email: dto.email?.trim().toLowerCase() || null,
                phone: dto.phone?.trim() || null,
                departmentId: dto.departmentId ?? null,
                position: dto.position?.trim() || null,
            },
            include: { department: { select: { id: true, name: true } } },
        }), 'Un employé utilise déjà ce matricule.');
    }
    updateCategory(id, dto) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        return this.updateWithPersistenceErrors(() => this.prisma.category.update({
            where: { id },
            data: {
                ...(dto.code !== undefined && {
                    code: dto.code.trim().toUpperCase(),
                }),
                ...(dto.name !== undefined && { name: dto.name.trim() }),
                ...(dto.description !== undefined && {
                    description: dto.description?.trim() || null,
                }),
            },
        }), 'Une catégorie utilise déjà ce code.');
    }
    updateDepartment(id, dto) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        return this.updateWithPersistenceErrors(() => this.prisma.department.update({
            where: { id },
            data: {
                ...(dto.code !== undefined && {
                    code: dto.code.trim().toUpperCase(),
                }),
                ...(dto.name !== undefined && { name: dto.name.trim() }),
                ...(dto.description !== undefined && {
                    description: dto.description?.trim() || null,
                }),
            },
        }), 'Un département utilise déjà ce code.');
    }
    async updateLocation(id, dto) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        const current = await this.prisma.location.findUnique({
            where: { id },
            select: { id: true, parentId: true },
        });
        if (!current)
            throw new NotFoundException('Emplacement introuvable.');
        if (dto.parentId !== undefined && dto.parentId !== current.parentId) {
            let parentId = dto.parentId;
            const visited = new Set();
            while (parentId) {
                if (parentId === id) {
                    throw new BadRequestException('Un emplacement ne peut pas devenir son propre descendant.');
                }
                if (visited.has(parentId))
                    break;
                visited.add(parentId);
                const parent = await this.prisma.location.findFirst({
                    where: { id: parentId, active: true },
                    select: { id: true, parentId: true },
                });
                if (!parent) {
                    throw new BadRequestException('L’emplacement parent est introuvable ou inactif.');
                }
                parentId = parent.parentId;
            }
        }
        return this.updateWithPersistenceErrors(() => this.prisma.location.update({
            where: { id },
            data: {
                ...(dto.code !== undefined && {
                    code: dto.code.trim().toUpperCase(),
                }),
                ...(dto.name !== undefined && { name: dto.name.trim() }),
                ...(dto.description !== undefined && {
                    description: dto.description?.trim() || null,
                }),
                ...(dto.parentId !== undefined && {
                    parentId: dto.parentId ?? null,
                }),
            },
            include: { parent: { select: { id: true, name: true } } },
        }), 'Un emplacement utilise déjà ce code.');
    }
    async updateEmployee(id, dto) {
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        const current = await this.prisma.employee.findUnique({
            where: { id },
            select: { id: true, departmentId: true },
        });
        if (!current)
            throw new NotFoundException('Employé introuvable.');
        if (dto.departmentId && dto.departmentId !== current.departmentId) {
            const department = await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true },
                select: { id: true },
            });
            if (!department) {
                throw new BadRequestException('Le département est introuvable ou inactif.');
            }
        }
        return this.updateWithPersistenceErrors(() => this.prisma.employee.update({
            where: { id },
            data: {
                ...(dto.matricule !== undefined && {
                    matricule: dto.matricule.trim().toUpperCase(),
                }),
                ...(dto.firstname !== undefined && {
                    firstname: dto.firstname.trim(),
                }),
                ...(dto.lastname !== undefined && {
                    lastname: dto.lastname.trim(),
                }),
                ...(dto.email !== undefined && {
                    email: dto.email?.trim().toLowerCase() || null,
                }),
                ...(dto.phone !== undefined && {
                    phone: dto.phone?.trim() || null,
                }),
                ...(dto.departmentId !== undefined && {
                    departmentId: dto.departmentId ?? null,
                }),
                ...(dto.position !== undefined && {
                    position: dto.position?.trim() || null,
                }),
            },
            include: { department: { select: { id: true, name: true } } },
        }), 'Un employé utilise déjà ce matricule.');
    }
    setCategoryActive(id, active) {
        return this.setActive(() => this.prisma.category.findUnique({
            where: { id },
            select: { id: true },
        }), () => this.prisma.category.update({ where: { id }, data: { active } }), 'Catégorie introuvable.');
    }
    setDepartmentActive(id, active) {
        return this.setActive(() => this.prisma.department.findUnique({
            where: { id },
            select: { id: true },
        }), () => this.prisma.department.update({ where: { id }, data: { active } }), 'Département introuvable.');
    }
    setLocationActive(id, active) {
        return this.setActive(() => this.prisma.location.findUnique({
            where: { id },
            select: { id: true },
        }), () => this.prisma.location.update({ where: { id }, data: { active } }), 'Emplacement introuvable.');
    }
    setEmployeeActive(id, active) {
        return this.setActive(() => this.prisma.employee.findUnique({
            where: { id },
            select: { id: true },
        }), () => this.prisma.employee.update({
            where: { id },
            data: { status: active ? 'ACTIVE' : 'INACTIVE' },
        }), 'Employé introuvable.');
    }
    async createWithUniqueCode(create, duplicateMessage) {
        try {
            return await create();
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002') {
                throw new ConflictException(duplicateMessage);
            }
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003') {
                throw new BadRequestException('Une référence liée est invalide ou n’est plus disponible.');
            }
            throw error;
        }
    }
    async updateWithPersistenceErrors(update, duplicateMessage, notFoundMessage = 'La référence est introuvable.') {
        try {
            return await update();
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002') {
                throw new ConflictException(duplicateMessage);
            }
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003') {
                throw new BadRequestException('Une référence liée est invalide ou n’est plus disponible.');
            }
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025') {
                throw new NotFoundException(notFoundMessage);
            }
            throw error;
        }
    }
    async setActive(find, update, notFoundMessage) {
        if (!(await find()))
            throw new NotFoundException(notFoundMessage);
        return this.updateWithPersistenceErrors(update, '', notFoundMessage);
    }
};
ReferencesService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ReferencesService);
export { ReferencesService };
//# sourceMappingURL=references.service.js.map