import type { AppRole } from './auth.types.js';
export declare const ROLES_KEY = "auth:roles";
export declare const Roles: (...roles: AppRole[]) => import("@nestjs/common").CustomDecorator<string>;
