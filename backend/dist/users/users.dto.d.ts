import { APP_ROLES } from '../auth/auth.types.js';
export declare class ListUsersDto {
    page: number;
    pageSize: number;
    q?: string;
    role?: (typeof APP_ROLES)[number];
}
export declare class CreateUserDto {
    email: string;
    password: string;
    role: (typeof APP_ROLES)[number];
}
export declare class UpdateUserDto {
    role?: (typeof APP_ROLES)[number];
    active?: boolean;
}
