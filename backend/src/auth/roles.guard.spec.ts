import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const reflector = {
    getAllAndOverride: vi.fn(),
  };

  function createContext(role: string): ExecutionContext {
    return {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-id', email: 'user@peex.example', role },
        }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows ADMIN through every role-restricted route', () => {
    reflector.getAllAndOverride.mockReturnValue(['TECHNICIEN']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext('ADMIN'))).toBe(true);
  });

  it('continues to enforce declared roles for other users', () => {
    reflector.getAllAndOverride.mockReturnValue(['TECHNICIEN']);
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(() => guard.canActivate(createContext('AGENT'))).toThrow(
      ForbiddenException,
    );
    expect(guard.canActivate(createContext('TECHNICIEN'))).toBe(true);
  });
});
