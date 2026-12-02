import { AuthService } from './auth.service.js';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto } from './auth.dto.js';
import type { AuthenticatedUser } from './auth.types.js';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(body: LoginDto): Promise<{
        accessToken: string;
        tokenType: string;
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
    logout(user: AuthenticatedUser): Promise<void>;
}
