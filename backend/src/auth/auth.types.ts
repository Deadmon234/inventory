export const APP_ROLES = [
  'ADMIN',
  'RESPONSABLE',
  'SUPERVISEUR',
  'AGENT',
  'TECHNICIEN',
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

export interface AccessTokenPayload {
  sub: string;
  ver: number;
  tokenUse: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  ver: number;
  tokenUse: 'refresh';
}
