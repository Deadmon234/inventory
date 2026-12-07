import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TrashModule } from './trash.module.js';

describe('TrashModule', () => {
  it('resolves the JWT guard dependencies for its controller', async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-jwt-secret-with-at-least-32-characters';

    try {
      const module = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
          TrashModule,
        ],
      })
        .overrideProvider(PrismaService)
        .useValue({})
        .compile();

      expect(module.get(JwtAuthGuard, { strict: false })).toBeInstanceOf(
        JwtAuthGuard,
      );
      await module.close();
    } finally {
      if (previousSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousSecret;
      }
    }
  });
});
