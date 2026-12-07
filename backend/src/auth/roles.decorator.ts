import { SetMetadata } from '@nestjs/common';
import type { AppRole } from './auth.types.js';

export const ROLES_KEY = 'auth:roles';

// Associe à une route les rôles qui peuvent l’appeler.
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
