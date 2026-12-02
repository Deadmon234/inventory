import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { MaintenanceController } from './maintenance.controller.js';

describe('MaintenanceController', () => {
  it('restricts maintenance and reassignment to authorized roles', () => {
    const reflector = new Reflector();
    const assignHandler = Object.getOwnPropertyDescriptor(
      MaintenanceController.prototype,
      'assignTechnician',
    )?.value;

    expect(reflector.get(ROLES_KEY, MaintenanceController)).toEqual([
      'ADMIN',
      'TECHNICIEN',
    ]);
    expect(reflector.get(ROLES_KEY, assignHandler)).toEqual(['ADMIN']);
  });
});
