// Liste des rôles utilisés par les routes et services de l’application.
export const APP_ROLES = [
  'ADMIN',
  'RESPONSABLE',
  'SUPERVISEUR',
  'AGENT',
  'TECHNICIEN',
] as const;

export type AppRole = (typeof APP_ROLES)[number];

// Profil minimal attaché à une requête après vérification du JWT.
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

// Charges utiles signées pour distinguer les jetons d’accès et de renouvellement.
export interface AccessTokenPayload {
  sub: string;
  ver: number;
  tokenUse: 'access';
}

// Charges utiles signées pour distinguer les jetons d’accès et de renouvellement.
export interface RefreshTokenPayload {
  sub: string;
  ver: number;
  tokenUse: 'refresh';
}
