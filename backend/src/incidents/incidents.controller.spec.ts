import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { IncidentsController } from './incidents.controller.js';

describe('IncidentsController', () => {
  it('limits assignment to admins and status updates to admins or responsible technicians', () => {
    const reflector = new Reflector();
    const assignmentHandler = Object.getOwnPropertyDescriptor(
      IncidentsController.prototype,
      'assignTechnician',
    )?.value;
    const statusHandler = Object.getOwnPropertyDescriptor(
      IncidentsController.prototype,
      'updateStatus',
    )?.value;

    expect(reflector.get(ROLES_KEY, assignmentHandler)).toEqual(['ADMIN']);
    expect(reflector.get(ROLES_KEY, statusHandler)).toEqual([
      'ADMIN',
      'TECHNICIEN',
    ]);
  });
});
