import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
// import { OAuth2Client } from 'google-auth-library';
import { createHash, randomBytes } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { compare, hash } from 'bcryptjs';
import { EmailOutboxService } from '../email/email-outbox.service.js';
import { createBrandedEmail } from '../email/welcome-email.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PASSWORD_RESET_TTL_MS } from './auth.constants.js';
import type {
  AccessTokenPayload,
  AuthenticatedUser,
  RefreshTokenPayload,
} from './auth.types.js';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const ACCESS_TOKEN_TTL = '15m';
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PASSWORD_RESET_RESPONSE = {
  message:
    'Si un compte actif correspond à cette adresse, un lien de réinitialisation lui sera envoyé.',
};

@Injectable()
export class AuthService {
  // private readonly googleOAuthClient = new OAuth2Client();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailOutbox: EmailOutboxService,
    private readonly config: ConfigService,
  ) {}

  // Vérifie les identifiants et ouvre une session avec jetons d’accès et de renouvellement.
  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        active: true,
        deletedAt: true,
        tokenVersion: true,
        role: { select: { name: true } },
      },
    });

    const passwordMatches = user
      ? await compare(password, user.passwordHash)
      : false;
    if (!user || !user.active || user.deletedAt || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createSession(user);
  }

  /*
  async loginWithGoogle(credential: string) { ... }
  */

  // Valide la session de renouvellement et émet un nouveau jeton d’accès.
  async refresh(refreshToken: string) {
    let payload: RefreshTokenPayload;
    try {
      payload =
        await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken);
    } catch (error) {
      if (
        error instanceof Error &&
        ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
          error.name,
        )
      ) {
        throw new UnauthorizedException('Invalid refresh session');
      }
      throw error;
    }

    if (
      payload.tokenUse !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      !UUID_PATTERN.test(payload.sub) ||
      !Number.isInteger(payload.ver) ||
      payload.ver < 0
    ) {
      throw new UnauthorizedException('Invalid refresh session');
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
      throw new UnauthorizedException('Invalid or revoked refresh session');
    }

    return this.createAccessSession(user);
  }

  // Invalide les jetons existants en incrémentant la version de session.
  async logout(userId: string): Promise<void> {
    const result = await this.prisma.user.updateMany({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new UnauthorizedException('User session no longer exists');
    }
  }

  // Enregistre une demande de réinitialisation sans révéler si l’adresse existe.
  async requestPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true, active: true, deletedAt: true },
    });
    if (!user?.active || user.deletedAt) return PASSWORD_RESET_RESPONSE;

    const now = new Date();
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
    const frontendUrl = this.config.getOrThrow<string>('FRONTEND_URL');
    const resetUrl = new URL('/reset-password', frontendUrl);
    resetUrl.searchParams.set('token', token);
    const resetEmail = createBrandedEmail({
      frontendUrl,
      title: 'Réinitialisation de votre mot de passe',
      greeting: 'Bonjour,',
      paragraphs: [
        'Une demande de réinitialisation du mot de passe de votre compte PEEX Inventory a été effectuée.',
        'Ce lien à usage unique est valide pendant 30 minutes.',
        'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
      ],
      action: {
        label: 'Réinitialiser mon mot de passe',
        url: resetUrl.toString(),
      },
    });

    await this.prisma.$transaction(async (transaction) => {
      const current = await transaction.passwordResetToken.findUnique({
        where: { userId: user.id },
        select: { createdAt: true },
      });
      if (
        current &&
        now.getTime() - current.createdAt.getTime() < PASSWORD_RESET_COOLDOWN_MS
      ) {
        return;
      }

      await transaction.passwordResetToken.upsert({
        where: { userId: user.id },
        create: { userId: user.id, tokenHash, expiresAt },
        update: { tokenHash, expiresAt, createdAt: now },
      });
      await transaction.emailOutbox.deleteMany({
        where: {
          userId: user.id,
          purpose: 'PASSWORD_RESET',
          status: { in: ['PENDING', 'FAILED'] },
        },
      });
      await this.emailOutbox.enqueue(transaction, [
        {
          userId: user.id,
          recipient: user.email,
          purpose: 'PASSWORD_RESET',
          deduplicationKey: `PASSWORD_RESET:${tokenHash}`,
          subject: 'Réinitialisation de votre mot de passe PEEX Inventory',
          ...resetEmail,
        },
      ]);
    });

    return PASSWORD_RESET_RESPONSE;
  }

  // Consomme le jeton à usage unique, change le mot de passe et révoque les sessions.
  async resetPassword(token: string, password: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const passwordHash = await hash(password, 12);
    const now = new Date();

    await this.prisma.$transaction(async (transaction) => {
      const reset = await transaction.passwordResetToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          user: { select: { active: true, deletedAt: true } },
        },
      });
      if (
        !reset ||
        reset.expiresAt <= now ||
        !reset.user.active ||
        reset.user.deletedAt
      ) {
        throw new BadRequestException(
          'Le lien de réinitialisation est invalide ou expiré.',
        );
      }

      const consumed = await transaction.passwordResetToken.deleteMany({
        where: { id: reset.id, tokenHash, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Le lien de réinitialisation est invalide ou expiré.',
        );
      }

      const updated = await transaction.user.updateMany({
        where: { id: reset.userId, active: true, deletedAt: null },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      });
      if (updated.count !== 1) {
        throw new BadRequestException(
          'Le lien de réinitialisation est invalide ou expiré.',
        );
      }

      await transaction.auditLog.create({
        data: {
          userId: reset.userId,
          action: 'PASSWORD_RESET',
          entity: 'USER',
          entityId: reset.userId,
        },
      });
    });

    return { message: 'Votre mot de passe a été réinitialisé.' };
  }

  // Limite les données exposées au frontend à l’identité et au rôle utiles.
  private toAuthenticatedUser(user: {
    id: string;
    email: string;
    role: { name: string };
  }): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      role: user.role.name,
    };
  }

  // Crée un JWT d’accès associé à la version de session courante.
  private async createAccessSession(user: {
    id: string;
    email: string;
    tokenVersion: number;
    role: { name: string };
  }) {
    const payload: AccessTokenPayload = {
      sub: user.id,
      ver: user.tokenVersion,
      tokenUse: 'access',
    };
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: ACCESS_TOKEN_TTL,
    });
    return {
      accessToken,
      tokenType: 'Bearer' as const,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: this.toAuthenticatedUser(user),
    };
  }

  // Génère le jeton de renouvellement associé au compte actif.
  private async createSession(user: {
    id: string;
    email: string;
    tokenVersion: number;
    role: { name: string };
  }) {
    const accessSession = await this.createAccessSession(user);
    const payload: RefreshTokenPayload = {
      sub: user.id,
      ver: user.tokenVersion,
      tokenUse: 'refresh',
    };
    const refreshToken = await this.jwtService.signAsync(payload);
    return { ...accessSession, refreshToken };
  }
}
