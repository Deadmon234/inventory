import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from './auth.types.js';
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly emailOutbox;
    private readonly config;
    constructor(prisma: PrismaService, jwtService: JwtService, emailOutbox: EmailOutboxService, config: ConfigService);
    login(email: string, password: string): Promise<{
        refreshToken: string;
        accessToken: string;
        tokenType: "Bearer";
        expiresIn: number;
        user: AuthenticatedUser;
    }>;
    refresh(refreshToken: string): Promise<{
        accessToken: string;
        tokenType: "Bearer";
        expiresIn: number;
        user: AuthenticatedUser;
    }>;
    logout(userId: string): Promise<void>;
    requestPasswordReset(email: string): Promise<{
        message: string;
    }>;
    resetPassword(token: string, password: string): Promise<{
        message: string;
    }>;
    private toAuthenticatedUser;
    private createAccessSession;
    private createSession;
}
