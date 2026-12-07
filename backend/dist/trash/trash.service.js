var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ConflictException, ForbiddenException, Injectable, NotFoundException, } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
export const TRASH_TYPES = [
    'EQUIPMENT',
    'ASSIGNMENT',
    'INCIDENT',
    'MAINTENANCE',
    'USER',
    'CATEGORY',
    'DEPARTMENT',
    'LOCATION',
    'EMPLOYEE',
];
const TRASH_TYPE_LABELS = {
    EQUIPMENT: 'Équipements',
    ASSIGNMENT: 'Affectations',
    INCIDENT: 'Incidents',
    MAINTENANCE: 'Maintenances',
    USER: 'Utilisateurs',
    CATEGORY: 'Catégories',
    DEPARTMENT: 'Départements',
    LOCATION: 'Emplacements',
    EMPLOYEE: 'Employés',
};
function isTrashType(value) {
    return TRASH_TYPES.some((type) => type === value);
}
function toDetails(...values) {
    return values.filter(Boolean).join(' · ') || '—';
}
let TrashService = class TrashService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(actor) {
        const types = TRASH_TYPES.filter((type) => this.canAccessType(type, actor));
        const items = (await Promise.all(types.map((type) => this.listType(type, actor))))
            .flat()
            .sort((left, right) => right.deletedAt.localeCompare(left.deletedAt));
        return {
            types: types.map((type) => ({ id: type, label: TRASH_TYPE_LABELS[type] })),
            items,
        };
    }
    async moveToTrash(typeValue, id, actor) {
        const type = this.parseType(typeValue);
        this.assertCanAccessType(type, actor);
        const record = await this.findRecord(type, id, actor, false);
        if (type === 'USER') {
            await this.assertUserCanBeTrashed(id, actor);
        }
        const deletedAt = new Date();
        await this.prisma.$transaction(async (transaction) => {
            const count = await this.updateDeletedState(transaction, type, id, false, deletedAt);
            if (count !== 1) {
                throw new ConflictException('Cet élément a déjà été supprimé ou modifié.');
            }
            await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'MOVED_TO_TRASH',
                    entity: type,
                    entityId: id,
                    changes: { label: record.label },
                },
            });
        });
        return { id, type, deletedAt: deletedAt.toISOString() };
    }
    async restore(typeValue, id, actor) {
        const type = this.parseType(typeValue);
        this.assertCanAccessType(type, actor);
        const record = await this.findRecord(type, id, actor, true);
        await this.prisma.$transaction(async (transaction) => {
            const count = await this.updateDeletedState(transaction, type, id, true, null);
            if (count !== 1) {
                throw new ConflictException('Cet élément a déjà été restauré ou modifié.');
            }
            await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'RESTORED_FROM_TRASH',
                    entity: type,
                    entityId: id,
                    changes: { label: record.label },
                },
            });
        });
        return { id, type, restored: true };
    }
    async permanentlyDelete(typeValue, id, actor) {
        if (actor.role !== 'ADMIN') {
            throw new ForbiddenException('Seul un administrateur peut supprimer définitivement un élément.');
        }
        const type = this.parseType(typeValue);
        const record = await this.findRecord(type, id, actor, true);
        try {
            await this.prisma.$transaction(async (transaction) => {
                if (type === 'USER') {
                    await transaction.auditLog.updateMany({
                        where: { userId: id },
                        data: { userId: null },
                    });
                }
                const count = await this.deleteTrashedRecord(transaction, type, id);
                if (count !== 1) {
                    throw new ConflictException('Cet élément a déjà été restauré ou supprimé.');
                }
                await transaction.auditLog.create({
                    data: {
                        userId: actor.id,
                        action: 'PERMANENTLY_DELETED',
                        entity: type,
                        entityId: id,
                        changes: { label: record.label },
                    },
                });
            });
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003') {
                throw new ConflictException('Des éléments encore présents dans la plateforme sont liés à cet enregistrement. Supprimez-les de la corbeille avant de réessayer.');
            }
            throw error;
        }
        return { id, type, permanentlyDeleted: true };
    }
    parseType(value) {
        if (!isTrashType(value)) {
            throw new NotFoundException('Type d’élément introuvable dans la corbeille.');
        }
        return value;
    }
    canAccessType(type, actor) {
        if (actor.role === 'ADMIN')
            return true;
        if (type === 'EQUIPMENT' || type === 'INCIDENT')
            return true;
        if (type === 'ASSIGNMENT') {
            return ['RESPONSABLE', 'SUPERVISEUR', 'AGENT'].includes(actor.role);
        }
        return type === 'MAINTENANCE' && actor.role === 'TECHNICIEN';
    }
    assertCanAccessType(type, actor) {
        if (!this.canAccessType(type, actor)) {
            throw new ForbiddenException('Votre rôle ne permet pas de gérer ce type d’élément.');
        }
    }
    async listType(type, actor) {
        const deletedAt = { not: null };
        switch (type) {
            case 'EQUIPMENT': {
                const items = await this.prisma.equipment.findMany({
                    where: { deletedAt },
                    select: { id: true, code: true, name: true, brand: true, deletedAt: true },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.code} · ${item.name}`,
                    details: toDetails(item.brand),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'ASSIGNMENT': {
                const items = await this.prisma.assignment.findMany({
                    where: { deletedAt },
                    select: {
                        id: true,
                        deletedAt: true,
                        equipment: { select: { code: true, name: true } },
                        employee: { select: { firstname: true, lastname: true } },
                        department: { select: { name: true } },
                        location: { select: { name: true } },
                        status: true,
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.equipment.code} · ${item.equipment.name}`,
                    details: toDetails(item.employee
                        ? `${item.employee.firstname} ${item.employee.lastname}`
                        : item.department?.name ?? item.location?.name, item.status),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'INCIDENT': {
                const items = await this.prisma.incident.findMany({
                    where: { deletedAt },
                    select: {
                        id: true,
                        reference: true,
                        problemType: true,
                        status: true,
                        deletedAt: true,
                        equipment: { select: { code: true, name: true } },
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.reference} · ${item.problemType}`,
                    details: toDetails(`${item.equipment.code} · ${item.equipment.name}`, item.status),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'MAINTENANCE': {
                const items = await this.prisma.maintenanceRecord.findMany({
                    where: {
                        deletedAt,
                        ...(actor.role === 'TECHNICIEN'
                            ? { technicianId: actor.id }
                            : {}),
                    },
                    select: {
                        id: true,
                        reference: true,
                        interventionType: true,
                        status: true,
                        deletedAt: true,
                        equipment: { select: { code: true, name: true } },
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.reference} · ${item.interventionType}`,
                    details: toDetails(`${item.equipment.code} · ${item.equipment.name}`, item.status),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'USER': {
                const items = await this.prisma.user.findMany({
                    where: { deletedAt },
                    select: {
                        id: true,
                        email: true,
                        active: true,
                        deletedAt: true,
                        role: { select: { name: true } },
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: item.email,
                    details: toDetails(item.role.name, item.active ? 'Actif' : 'Inactif'),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'CATEGORY': {
                const items = await this.prisma.category.findMany({
                    where: { deletedAt },
                    select: { id: true, code: true, name: true, description: true, deletedAt: true },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.name} · ${item.code}`,
                    details: toDetails(item.description),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'DEPARTMENT': {
                const items = await this.prisma.department.findMany({
                    where: { deletedAt },
                    select: { id: true, code: true, name: true, description: true, deletedAt: true },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.name} · ${item.code}`,
                    details: toDetails(item.description),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'LOCATION': {
                const items = await this.prisma.location.findMany({
                    where: { deletedAt },
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        description: true,
                        deletedAt: true,
                        parent: { select: { name: true } },
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.name} · ${item.code}`,
                    details: toDetails(item.description, item.parent?.name),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
            case 'EMPLOYEE': {
                const items = await this.prisma.employee.findMany({
                    where: { deletedAt },
                    select: {
                        id: true,
                        matricule: true,
                        firstname: true,
                        lastname: true,
                        email: true,
                        deletedAt: true,
                    },
                });
                return items.map((item) => ({
                    id: item.id,
                    type,
                    label: `${item.firstname} ${item.lastname} · ${item.matricule}`,
                    details: toDetails(item.email),
                    deletedAt: item.deletedAt?.toISOString() ?? '',
                }));
            }
        }
    }
    async findRecord(type, id, actor, inTrash) {
        const deletedAt = inTrash ? { not: null } : null;
        switch (type) {
            case 'EQUIPMENT': {
                const item = await this.prisma.equipment.findFirst({
                    where: { id, deletedAt },
                    select: { code: true, name: true, brand: true },
                });
                if (item)
                    return { label: `${item.code} · ${item.name}`, details: toDetails(item.brand) };
                break;
            }
            case 'ASSIGNMENT': {
                const item = await this.prisma.assignment.findFirst({
                    where: { id, deletedAt },
                    select: { equipment: { select: { code: true, name: true } } },
                });
                if (item)
                    return { label: `${item.equipment.code} · ${item.equipment.name}`, details: '' };
                break;
            }
            case 'INCIDENT': {
                const item = await this.prisma.incident.findFirst({
                    where: { id, deletedAt },
                    select: { reference: true, problemType: true },
                });
                if (item) {
                    return { label: `${item.reference} · ${item.problemType}`, details: '' };
                }
                break;
            }
            case 'MAINTENANCE': {
                const item = await this.prisma.maintenanceRecord.findFirst({
                    where: {
                        id,
                        deletedAt,
                        ...(actor.role === 'TECHNICIEN' ? { technicianId: actor.id } : {}),
                    },
                    select: { reference: true, interventionType: true },
                });
                if (item)
                    return { label: `${item.reference} · ${item.interventionType}`, details: '' };
                break;
            }
            case 'USER': {
                if (actor.role !== 'ADMIN')
                    break;
                const item = await this.prisma.user.findFirst({
                    where: { id, deletedAt },
                    select: { email: true, role: { select: { name: true } } },
                });
                if (item)
                    return { label: item.email, details: item.role.name };
                break;
            }
            case 'CATEGORY': {
                if (actor.role !== 'ADMIN')
                    break;
                const item = await this.prisma.category.findFirst({
                    where: { id, deletedAt },
                    select: { code: true, name: true },
                });
                if (item)
                    return { label: `${item.name} · ${item.code}`, details: '' };
                break;
            }
            case 'DEPARTMENT': {
                if (actor.role !== 'ADMIN')
                    break;
                const item = await this.prisma.department.findFirst({
                    where: { id, deletedAt },
                    select: { code: true, name: true },
                });
                if (item)
                    return { label: `${item.name} · ${item.code}`, details: '' };
                break;
            }
            case 'LOCATION': {
                if (actor.role !== 'ADMIN')
                    break;
                const item = await this.prisma.location.findFirst({
                    where: { id, deletedAt },
                    select: { code: true, name: true },
                });
                if (item)
                    return { label: `${item.name} · ${item.code}`, details: '' };
                break;
            }
            case 'EMPLOYEE': {
                if (actor.role !== 'ADMIN')
                    break;
                const item = await this.prisma.employee.findFirst({
                    where: { id, deletedAt },
                    select: { matricule: true, firstname: true, lastname: true },
                });
                if (item) {
                    return {
                        label: `${item.firstname} ${item.lastname} · ${item.matricule}`,
                        details: '',
                    };
                }
                break;
            }
        }
        throw new NotFoundException(inTrash
            ? 'Élément introuvable dans la corbeille.'
            : 'Élément introuvable ou déjà placé dans la corbeille.');
    }
    async assertUserCanBeTrashed(id, actor) {
        if (id === actor.id) {
            throw new ConflictException('Vous ne pouvez pas placer votre propre compte dans la corbeille.');
        }
        const user = await this.prisma.user.findFirst({
            where: { id, deletedAt: null },
            select: { active: true, role: { select: { name: true } } },
        });
        if (!user || !user.active || user.role.name !== 'ADMIN')
            return;
        const activeAdmins = await this.prisma.user.count({
            where: {
                active: true,
                deletedAt: null,
                role: { name: 'ADMIN' },
            },
        });
        if (activeAdmins <= 1) {
            throw new ConflictException('Le dernier administrateur actif ne peut pas être placé dans la corbeille.');
        }
    }
    async updateDeletedState(transaction, type, id, currentlyDeleted, deletedAt) {
        const where = { id, deletedAt: currentlyDeleted ? { not: null } : null };
        switch (type) {
            case 'EQUIPMENT':
                return (await transaction.equipment.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'ASSIGNMENT':
                return (await transaction.assignment.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'INCIDENT':
                return (await transaction.incident.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'MAINTENANCE':
                return (await transaction.maintenanceRecord.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'USER':
                return (await transaction.user.updateMany({
                    where,
                    data: { deletedAt, tokenVersion: { increment: 1 } },
                })).count;
            case 'CATEGORY':
                return (await transaction.category.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'DEPARTMENT':
                return (await transaction.department.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'LOCATION':
                return (await transaction.location.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
            case 'EMPLOYEE':
                return (await transaction.employee.updateMany({
                    where,
                    data: { deletedAt },
                })).count;
        }
    }
    async deleteTrashedRecord(transaction, type, id) {
        const where = { id, deletedAt: { not: null } };
        switch (type) {
            case 'EQUIPMENT':
                return (await transaction.equipment.deleteMany({ where })).count;
            case 'ASSIGNMENT':
                return (await transaction.assignment.deleteMany({ where })).count;
            case 'INCIDENT':
                return (await transaction.incident.deleteMany({ where })).count;
            case 'MAINTENANCE':
                return (await transaction.maintenanceRecord.deleteMany({ where })).count;
            case 'USER':
                return (await transaction.user.deleteMany({ where })).count;
            case 'CATEGORY':
                return (await transaction.category.deleteMany({ where })).count;
            case 'DEPARTMENT':
                return (await transaction.department.deleteMany({ where })).count;
            case 'LOCATION':
                return (await transaction.location.deleteMany({ where })).count;
            case 'EMPLOYEE':
                return (await transaction.employee.deleteMany({ where })).count;
        }
    }
};
TrashService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], TrashService);
export { TrashService };
//# sourceMappingURL=trash.service.js.map