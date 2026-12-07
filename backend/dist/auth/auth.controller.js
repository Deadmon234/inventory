var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Body, Get, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException, UseGuards, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto, } from './auth.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';
const REFRESH_COOKIE_NAME = 'peex.refresh';
function readCookie(cookieHeader, name) {
    const prefix = `${name}=`;
    const cookie = cookieHeader
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix));
    return cookie ? cookie.slice(prefix.length) : null;
}
let AuthController = class AuthController {
    authService;
    config;
    constructor(authService, config) {
        this.authService = authService;
        this.config = config;
    }
    async login(body, response) {
        const session = await this.authService.login(body.email, body.password);
        const { refreshToken, ...responseBody } = session;
        response.cookie(REFRESH_COOKIE_NAME, refreshToken, this.refreshCookieOptions());
        return responseBody;
    }
    async refresh(request, response) {
        const refreshToken = readCookie(request.headers.cookie, REFRESH_COOKIE_NAME);
        if (!refreshToken) {
            response.clearCookie(REFRESH_COOKIE_NAME, this.refreshCookieOptions());
            throw new UnauthorizedException('Refresh session required');
        }
        try {
            return await this.authService.refresh(refreshToken);
        }
        catch (error) {
            if (error instanceof UnauthorizedException) {
                response.clearCookie(REFRESH_COOKIE_NAME, this.refreshCookieOptions());
            }
            throw error;
        }
    }
    forgotPassword(body) {
        return this.authService.requestPasswordReset(body.email);
    }
    resetPassword(body) {
        return this.authService.resetPassword(body.token, body.password);
    }
    me(user) {
        return user;
    }
    async logout(user, response) {
        await this.authService.logout(user.id);
        response.clearCookie(REFRESH_COOKIE_NAME, this.refreshCookieOptions());
    }
    refreshCookieOptions() {
        const isProduction = this.config.get('NODE_ENV') === 'production';
        return {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'none' : 'lax',
            path: '/api/auth',
        };
    }
};
__decorate([
    Post('login'),
    HttpCode(HttpStatus.OK),
    __param(0, Body()),
    __param(1, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [LoginDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    Post('refresh'),
    HttpCode(HttpStatus.OK),
    __param(0, Req()),
    __param(1, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "refresh", null);
__decorate([
    Post('forgot-password'),
    HttpCode(HttpStatus.OK),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ForgotPasswordDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "forgotPassword", null);
__decorate([
    Post('reset-password'),
    HttpCode(HttpStatus.OK),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ResetPasswordDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "resetPassword", null);
__decorate([
    Get('me'),
    UseGuards(JwtAuthGuard, RolesGuard),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Object)
], AuthController.prototype, "me", null);
__decorate([
    Post('logout'),
    HttpCode(HttpStatus.NO_CONTENT),
    UseGuards(JwtAuthGuard, RolesGuard),
    __param(0, CurrentUser()),
    __param(1, Res({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
AuthController = __decorate([
    Controller('api/auth'),
    __metadata("design:paramtypes", [AuthService,
        ConfigService])
], AuthController);
export { AuthController };
//# sourceMappingURL=auth.controller.js.map