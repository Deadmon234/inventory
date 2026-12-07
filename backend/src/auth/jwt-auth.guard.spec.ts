import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  it('does not accept a refresh token as an access token', async () => {
    const jwtService = {
      verifyAsync: vi.fn().mockResolvedValue({
        sub: 'e7ba8a75-26ef-4a2d-a209-827d4c11a770',
        ver: 0,
        tokenUse: 'refresh',
      }),
    };
    const prisma = { user: { findUnique: vi.fn() } };
    const request = { headers: { authorization: 'Bearer refresh-token' } };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      prisma as unknown as PrismaService,
    );

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});
