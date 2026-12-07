import {
  Controller,
  Body,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import {
  ForgotPasswordDto,
  LoginDto,
  ResetPasswordDto,
} from './auth.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { AuthenticatedUser } from './auth.types.js';
import { RolesGuard } from './roles.guard.js';

const REFRESH_COOKIE_NAME = 'peex.refresh';

// Extrait une valeur de cookie sans dépendre d’un middleware de parsing supplémentaire.
function readCookie(cookieHeader: string | undefined, name: string): string | null {
  const prefix = `${name}=`;
  const cookie = cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) : null;
}

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  // Authentifie l’utilisateur et garde le jeton de renouvellement dans un cookie HttpOnly.
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.login(body.email, body.password);
    const { refreshToken, ...responseBody } = session;
    response.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      this.refreshCookieOptions(),
    );
    return responseBody;
  }

  /*
  @Post('google')
  async loginWithGoogle(...) { ... }
  */

  // Renouvelle le jeton d’accès à partir du cookie de session, puis l’efface si la session est invalide.
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = readCookie(
      request.headers.cookie,
      REFRESH_COOKIE_NAME,
    );
    if (!refreshToken) {
      response.clearCookie(
        REFRESH_COOKIE_NAME,
        this.refreshCookieOptions(),
      );
      throw new UnauthorizedException('Refresh session required');
    }

    try {
      return await this.authService.refresh(refreshToken);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        response.clearCookie(
          REFRESH_COOKIE_NAME,
          this.refreshCookieOptions(),
        );
      }
      throw error;
    }
  }

  // Demande un lien de réinitialisation sans exposer l’existence d’un compte.
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(body.email);
  }

  // Valide le jeton à usage unique et transmet le nouveau mot de passe au service.
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body.token, body.password);
  }

  // Renvoie l’identité déjà vérifiée par le guard JWT.
  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }

  // Révoque la session courante et supprime le cookie de renouvellement.
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.logout(user.id);
    response.clearCookie(REFRESH_COOKIE_NAME, this.refreshCookieOptions());
  }

  // Configure le cookie de session selon l’environnement d’exécution.
  private refreshCookieOptions() {
    const isProduction =
      this.config.get<string>('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? ('none' as const) : ('lax' as const),
      path: '/api/auth',
    };
  }
}
