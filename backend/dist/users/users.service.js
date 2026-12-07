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
import { hash } from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { PASSWORD_RESET_TTL_MS } from '../auth/auth.constants.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { createWelcomeEmail, getRoleDisplayLabel, } from '../email/welcome-email.js';
import { APP_ROLES } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
const USER_SELECT = {
    id: true,
    email: true,
    active: true,
    createdAt: true,
    role: { select: { name: true } },
};
let UsersService = class UsersService {
    prisma;
    emailOutbox;
    config;
    constructor(prisma, emailOutbox, config) {
        this.prisma = prisma;
        this.emailOutbox = emailOutbox;
        this.config = config;
    }
    async list(query) {
        const where = { deletedAt: null };
        if (query.role)
            where.role = { name: query.role };
        if (query.q?.trim()) {
            where.email = { contains: query.q.trim(), mode: 'insensitive' };
        }
        const skip = (query.page - 1) * query.pageSize;
        const [items, total] = await Promise.all([
            this.prisma.user.findMany({
                where,
                skip,
                take: query.pageSize,
                orderBy: [{ email: 'asc' }, { id: 'asc' }],
                select: USER_SELECT,
            }),
            this.prisma.user.count({ where }),
        ]);
        return {
            items: items.map((item) => ({
                ...item,
                role: item.role.name,
            })),
            page: query.page,
            pageSize: query.pageSize,
            total,
        };
    }
    listRoles() {
        return this.prisma.role.findMany({
            where: { name: { in: [...APP_ROLES] } },
            orderBy: { name: 'asc' },
            select: { name: true, description: true },
        });
    }
    async create(dto, actor) {
        const passwordHash = await hash(randomBytes(32).toString('base64url'), 12);
        const token = randomBytes(32).toString('hex');
        const tokenHash = createHash('sha256').update(token).digest('hex');
        const now = new Date();
        const resetUrl = new URL('/reset-password', this.config.getOrThrow('FRONTEND_URL'));
        resetUrl.searchParams.set('token', token);
        const welcomeEmail = createWelcomeEmail({
            kind: 'USER',
            role: dto.role,
            frontendUrl: this.config.getOrThrow('FRONTEND_URL'),
            setupUrl: resetUrl.toString(),
        });
        try {
            return await this.prisma.$transaction(async (transaction) => {
                const user = await transaction.user.create({
                    data: {
                        email: dto.email,
                        passwordHash,
                        role: { connect: { name: dto.role } },
                    },
                    select: USER_SELECT,
                });
                await transaction.passwordResetToken.create({
                    data: {
                        userId: user.id,
                        tokenHash,
                        expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
                    },
                });
                await transaction.notification.create({
                    data: {
                        userId: user.id,
                        deduplicationKey: `WELCOME:USER:${user.id}`,
                        title: 'Bienvenue sur PEEX Inventory',
                        message: `Votre compte a été créé avec le rôle ${getRoleDisplayLabel(dto.role)}. Consultez votre e-mail pour définir votre mot de passe.`,
                        entityType: 'ACCOUNT',
                        entityId: user.id,
                    },
                });
                await this.emailOutbox.enqueue(transaction, [
                    {
                        userId: user.id,
                        recipient: user.email,
                        purpose: 'ACCOUNT_SETUP',
                        deduplicationKey: `ACCOUNT_SETUP:${tokenHash}`,
                        ...welcomeEmail,
                    },
                ]);
                await transaction.auditLog.create({
                    data: {
                        userId: actor.id,
                        action: 'CREATED',
                        entity: 'USER',
                        entityId: user.id,
                        changes: { email: user.email, role: dto.role },
                    },
                });
                return { ...user, role: user.role.name };
            });
        }
        catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002') {
                throw new ConflictException('Un compte utilise déjà cette adresse e-mail.');
            }
            if (error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025') {
                throw new BadRequestException('Le rôle sélectionné est introuvable. Vérifiez le seed des rôles.');
            }
            throw error;
        }
    }
    async update(id, dto, actor) {
        const current = await this.prisma.user.findFirst({
            where: { id, deletedAt: null },
            select: { id: true, email: true, active: true, role: { select: { name: true } } },
        });
        if (!current)
            throw new NotFoundException('Utilisateur introuvable.');
        if (dto.role === undefined && dto.active === undefined) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        const nextRole = dto.role ?? current.role.name;
        const nextActive = dto.active ?? current.active;
        if (nextRole === current.role.name && nextActive === current.active) {
            throw new BadRequestException('Aucune modification à enregistrer.');
        }
        if (actor.id === current.id &&
            (nextRole !== current.role.name || nextActive !== current.active)) {
            throw new ConflictException('Un administrateur ne peut pas modifier son propre rôle ou désactiver son compte.');
        }
        if (current.role.name === 'ADMIN' &&
            current.active &&
            (nextRole !== 'ADMIN' || !nextActive)) {
            const activeAdmins = await this.prisma.user.count({
                where: {
                    active: true,
                    deletedAt: null,
                    role: { name: 'ADMIN' },
                },
            });
            if (activeAdmins <= 1) {
                throw new ConflictException('Le dernier administrateur actif ne peut pas être désactivé ni rétrogradé.');
            }
        }
        const changes = {};
        if (nextRole !== current.role.name) {
            changes.fromRole = current.role.name;
            changes.toRole = nextRole;
        }
        if (nextActive !== current.active) {
            changes.fromActive = current.active;
            changes.toActive = nextActive;
        }
        return this.prisma.$transaction(async (transaction) => {
            const updated = await transaction.user.update({
                where: { id },
                data: {
                    ...(dto.role ? { role: { connect: { name: dto.role } } } : {}),
                    ...(dto.active !== undefined ? { active: dto.active } : {}),
                    tokenVersion: { increment: 1 },
                },
                select: USER_SELECT,
            });
            await transaction.auditLog.create({
                data: {
                    userId: actor.id,
                    action: 'UPDATED',
                    entity: 'USER',
                    entityId: id,
                    changes,
                },
            });
            return { ...updated, role: updated.role.name };
        });
    }
};
UsersService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EmailOutboxService,
        ConfigService])
], UsersService);
export { UsersService };
//# sourceMappingURL=users.service.js.map