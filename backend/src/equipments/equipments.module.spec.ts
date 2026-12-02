import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EquipmentsController } from './equipments.controller.js';
import { EquipmentsModule } from './equipments.module.js';

describe('EquipmentsModule', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('resolves the exported authentication guards and their dependencies', async () => {
    vi.stubEnv('JWT_SECRET', 'test-jwt-secret-that-is-at-least-32-bytes');
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        PrismaModule,
        EquipmentsModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    expect(module.get(EquipmentsController)).toBeDefined();
    await module.close();
  });
});
