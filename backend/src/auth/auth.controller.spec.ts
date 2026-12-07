import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

describe('AuthController session cookie', () => {
  const authService = {
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  };
  const config = { get: vi.fn(() => 'development') };
  let controller: AuthController;

  beforeEach(async () => {
    vi.clearAllMocks();
    controller = new AuthController(
      authService as unknown as AuthService,
      config as unknown as ConfigService,
    );
  });

  it('sets the refresh token in an HttpOnly browser-session cookie', async () => {
    authService.login.mockResolvedValue({
      accessToken: 'access-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      refreshToken: 'refresh-token',
      user: { id: 'user-id', email: 'user@peex.example', role: 'ADMIN' },
    });
    const responseMock = { cookie: vi.fn() };
    const response = responseMock as unknown as Response;

    await expect(
      controller.login(
        { email: 'user@peex.example', password: 'password' },
        response,
      ),
    ).resolves.toEqual({
      accessToken: 'access-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: { id: 'user-id', email: 'user@peex.example', role: 'ADMIN' },
    });
    expect(responseMock.cookie).toHaveBeenCalledWith(
      'peex.refresh',
      'refresh-token',
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/api/auth',
      }),
    );
  });

  it('reads the refresh cookie and clears it when the session was revoked', async () => {
    authService.refresh.mockRejectedValue(
      new UnauthorizedException('Invalid refresh session'),
    );
    const responseMock = { clearCookie: vi.fn() };
    const response = responseMock as unknown as Response;
    const request = {
      headers: { cookie: 'other=value; peex.refresh=refresh-token' },
    } as Request;

    await expect(controller.refresh(request, response)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(authService.refresh).toHaveBeenCalledWith('refresh-token');
    expect(responseMock.clearCookie).toHaveBeenCalledWith(
      'peex.refresh',
      expect.objectContaining({ httpOnly: true, path: '/api/auth' }),
    );
  });

  // Test de session Google désactivé avec la fonctionnalité.
});
