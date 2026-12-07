import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUserDto, ListUsersDto, UpdateUserDto } from './users.dto.js';
export declare class UsersService {
    private readonly prisma;
    private readonly emailOutbox;
    private readonly config;
    constructor(prisma: PrismaService, emailOutbox: EmailOutboxService, config: ConfigService);
    list(query: ListUsersDto): Promise<{
        items: {
            role: string;
            id: string;
            createdAt: Date;
            email: string;
            active: boolean;
        }[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    listRoles(): Prisma.PrismaPromise<{
        name: string;
        description: string | null;
    }[]>;
    create(dto: CreateUserDto, actor: AuthenticatedUser): Promise<{
        role: string;
        id: string;
        createdAt: Date;
        email: string;
        active: boolean;
    }>;
    update(id: string, dto: UpdateUserDto, actor: AuthenticatedUser): Promise<{
        role: string;
        id: string;
        createdAt: Date;
        email: string;
        active: boolean;
    }>;
}
