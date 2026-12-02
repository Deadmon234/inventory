import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CreateUserDto, ListUsersDto, UpdateUserDto } from './users.dto.js';
import { UsersService } from './users.service.js';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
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
    listRoles(): import("@prisma/client").Prisma.PrismaPromise<{
        name: string;
        description: string | null;
    }[]>;
    create(body: CreateUserDto, actor: AuthenticatedUser): Promise<{
        role: string;
        id: string;
        createdAt: Date;
        email: string;
        active: boolean;
    }>;
    update(id: string, body: UpdateUserDto, actor: AuthenticatedUser): Promise<{
        role: string;
        id: string;
        createdAt: Date;
        email: string;
        active: boolean;
    }>;
}
