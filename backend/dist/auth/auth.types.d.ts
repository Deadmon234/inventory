export declare const APP_ROLES: readonly ["ADMIN", "RESPONSABLE", "SUPERVISEUR", "AGENT", "TECHNICIEN"];
export type AppRole = (typeof APP_ROLES)[number];
export interface AuthenticatedUser {
    id: string;
    email: string;
    role: string;
}
export interface AccessTokenPayload {
    sub: string;
    ver: number;
}
