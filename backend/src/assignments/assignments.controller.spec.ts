import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { AssignmentsController } from './assignments.controller.js';

describe('AssignmentsController authorization', () => {
  const reflector = new Reflector();

  it('restricts assignment reads and writes to operational roles', () => {
    const expectedRoles = ['ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT'];
    const methods = [
      'list',
      'getFilters',
      'getSummary',
      'create',
      'returnAssignment',
    ] as const;

    for (const method of methods) {
      expect(
        reflector.getAllAndOverride(ROLES_KEY, [
          AssignmentsController.prototype[method],
          AssignmentsController,
        ]),
      ).toEqual(expectedRoles);
    }
  });
});
