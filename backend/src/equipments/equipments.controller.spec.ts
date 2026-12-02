import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { EquipmentsController } from './equipments.controller.js';

describe('EquipmentsController', () => {
  it('restricts equipment mutations to administrators', () => {
    const reflector = new Reflector();
    const mutations = ['create', 'update', 'archive', 'unarchive'] as const;

    for (const mutation of mutations) {
      const handler = Object.getOwnPropertyDescriptor(
        EquipmentsController.prototype,
        mutation,
      )?.value;
      expect(reflector.get(ROLES_KEY, handler)).toEqual(['ADMIN']);
    }
  });
});
