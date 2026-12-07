var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, UnauthorizedException, } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let JwtAuthGuard = class JwtAuthGuard {
    jwtService;
    prisma;
    constructor(jwtService, prisma) {
        this.jwtService = jwtService;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authorization = request.headers.authorization;
        const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
        if (!token) {
            throw new UnauthorizedException('Bearer access token required');
        }
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(token);
        }
        catch (error) {
            if (error instanceof Error &&
                ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
                throw new UnauthorizedException('Invalid or expired access token');
            }
            throw error;
        }
        if (payload.tokenUse !== 'access' ||
            typeof payload.sub !== 'string' ||
            !UUID_PATTERN.test(payload.sub) ||
            !Number.isInteger(payload.ver) ||
            payload.ver < 0) {
            throw new UnauthorizedException('Invalid access token claims');
        }
        const user = await this.prisma.user.findUnique({
            where: { id: payload.sub },
            select: {
                id: true,
                email: true,
                active: true,
                deletedAt: true,
                tokenVersion: true,
                role: { select: { name: true } },
            },
        });
        if (!user ||
            !user.active ||
            user.deletedAt ||
            user.tokenVersion !== payload.ver) {
            throw new UnauthorizedException('Invalid or revoked access token');
        }
        request.user = {
            id: user.id,
            email: user.email,
            role: user.role.name,
        };
        return true;
    }
};
JwtAuthGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [JwtService,
        PrismaService])
], JwtAuthGuard);
export { JwtAuthGuard };
//# sourceMappingURL=jwt-auth.guard.js.map