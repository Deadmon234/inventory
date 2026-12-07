import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AccessTokenPayload,
  AuthenticatedUser,
} from './auth.types.js';

type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

// Vérifie le format de l’identifiant du compte contenu dans le jeton.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  // Vérifie le jeton puis recharge en base le compte et sa version de session.
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      throw new UnauthorizedException('Bearer access token required');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
    } catch (error) {
      if (
        error instanceof Error &&
        ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
          error.name,
        )
      ) {
        throw new UnauthorizedException('Invalid or expired access token');
      }
      throw error;
    }

    if (
      payload.tokenUse !== 'access' ||
      typeof payload.sub !== 'string' ||
      !UUID_PATTERN.test(payload.sub) ||
      !Number.isInteger(payload.ver) ||
      payload.ver < 0
    ) {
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

    if (
      !user ||
      !user.active ||
      user.deletedAt ||
      user.tokenVersion !== payload.ver
    ) {
      throw new UnauthorizedException('Invalid or revoked access token');
    }

    request.user = {
      id: user.id,
      email: user.email,
      role: user.role.name,
    };
    return true;
  }
}
