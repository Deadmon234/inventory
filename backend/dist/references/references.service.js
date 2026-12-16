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
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { createWelcomeEmail } from '../email/welcome-email.js';
import { PrismaService } from '../prisma/prisma.service.js';
let ReferencesService = class ReferencesService {
    prisma;
    emailOutbox;
    config;
    constructor(prisma, emailOutbox, config) {
        this.prisma = prisma;
        this.emailOutbox = emailOutbox;
        this.config = config;
    }
    async list() {
        const [categories, departments, locations, employees] = await Promise.all([
            this.prisma.category.findMany({
                where: { deletedAt: null },
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
            }),
            this.prisma.department.findMany({
                where: { deletedAt: null },
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
            }),
            this.prisma.location.findMany({
                where: { deletedAt: null },
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
                include: { parent: { select: { id: true, name: true } } },
            }),
            this.prisma.employee.findMany({
                where: { deletedAt: null },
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
                where: { id: dto.parentId, active: true, deletedAt: null },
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
        const department = dto.departmentId
            ? await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true, deletedAt: null },
                select: { id: true, name: true },
            })
            : null;
        if (dto.departmentId && !department) {
            throw new BadRequestException('Le département est introuvable ou inactif.');
        }
        const type = dto.type ?? 'EMPLOYEE';
        const email = dto.email.trim().toLowerCase();
        const firstName = dto.firstname.trim();
        const lastName = dto.lastname.trim();
        const matricule = dto.matricule.trim().toUpperCase();
        const phone = dto.phone?.trim() || null;
        const position = dto.position?.trim() || null;
        const welcomeEmail = createWelcomeEmail({
            kind: type,
            recipientName: `${firstName} ${lastName}`,
            referenceCode: matricule,
            frontendUrl: this.config.getOrThrow('FRONTEND_URL'),
            ...(department ? { departmentName: department.name } : {}),
            ...(position ? { position } : {}),
            ...(phone ? { phone } : {}),
        });
        return this.createWithUniqueCode(() => this.prisma.$transaction(async (transaction) => {
            const employee = await transaction.employee.create({
                data: {
                    type,
                    matricule,
                    firstname: firstName,
                    lastname: lastName,
                    email,
                    phone,
                    departmentId: dto.departmentId ?? null,
                    position,
                },
                include: { department: { select: { id: true, name: true } } },
            });
            await this.emailOutbox.enqueue(transaction, [
                {
                    userId: null,
                    recipient: email,
                    purpose: 'WELCOME',
                    deduplicationKey: `WELCOME:EMPLOYEE:${employee.id}`,
                    ...welcomeEmail,
                },
            ]);
            return employee;
        }), 'Un employé utilise déjà ce matricule.');
    }
    async updateCategory(id, dto) {
        const current = await this.prisma.category.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        });
        if (!current)
            throw new NotFoundException('Catégorie introuvable.');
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
    async updateDepartment(id, dto) {
        const current = await this.prisma.department.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        });
        if (!current)
            throw new NotFoundException('Département introuvable.');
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
        const current = await this.prisma.location.findFirst({
            where: { id, deletedAt: null },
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
                    where: { id: parentId, active: true, deletedAt: null },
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
        const current = await this.prisma.employee.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, departmentId: true },
        });
        if (!current)
            throw new NotFoundException('Employé introuvable.');
        if (dto.departmentId && dto.departmentId !== current.departmentId) {
            const department = await this.prisma.department.findFirst({
                where: { id: dto.departmentId, active: true, deletedAt: null },
                select: { id: true },
            });
            if (!department) {
                throw new BadRequestException('Le département est introuvable ou inactif.');
            }
        }
        return this.updateWithPersistenceErrors(() => this.prisma.employee.update({
            where: { id },
            data: {
                ...(dto.type !== undefined && { type: dto.type }),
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
        return this.setActive(() => this.prisma.category.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        }), () => this.prisma.category.update({ where: { id }, data: { active } }), 'Catégorie introuvable.');
    }
    setDepartmentActive(id, active) {
        return this.setActive(() => this.prisma.department.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        }), () => this.prisma.department.update({ where: { id }, data: { active } }), 'Département introuvable.');
    }
    setLocationActive(id, active) {
        return this.setActive(() => this.prisma.location.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        }), () => this.prisma.location.update({ where: { id }, data: { active } }), 'Emplacement introuvable.');
    }
    setEmployeeActive(id, active) {
        return this.setActive(() => this.prisma.employee.findFirst({
            where: { id, deletedAt: null },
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
    __metadata("design:paramtypes", [PrismaService,
        EmailOutboxService,
        ConfigService])
], ReferencesService);
export { ReferencesService };
//# sourceMappingURL=references.service.js.map