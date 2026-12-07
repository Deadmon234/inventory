import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto } from './auth.dto.js';
import type { AuthenticatedUser } from './auth.types.js';
export declare class AuthController {
    private readonly authService;
    private readonly config;
    constructor(authService: AuthService, config: ConfigService);
    login(body: LoginDto, response: Response): Promise<{
        accessToken: string;
        tokenType: "Bearer";
        expiresIn: number;
        user: AuthenticatedUser;
    }>;
    refresh(request: Request, response: Response): Promise<{
        accessToken: string;
        tokenType: "Bearer";
        expiresIn: number;
        user: AuthenticatedUser;
    }>;
    forgotPassword(body: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(body: ResetPasswordDto): Promise<{
        message: string;
    }>;
    me(user: AuthenticatedUser): AuthenticatedUser;
    logout(user: AuthenticatedUser, response: Response): Promise<void>;
    private refreshCookieOptions;
}
