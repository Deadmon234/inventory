import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { SettingsController } from './settings.controller.js';

describe('SettingsController authorization', () => {
  it('restricts reading and writing platform settings to ADMIN', () => {
    const reflector = new Reflector();

    for (const method of ['get', 'update'] as const) {
      expect(
        reflector.getAllAndOverride(ROLES_KEY, [
          SettingsController.prototype[method],
          SettingsController,
        ]),
      ).toEqual(['ADMIN']);
    }
  });
});
