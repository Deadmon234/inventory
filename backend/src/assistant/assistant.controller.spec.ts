import { ConfigService } from '@nestjs/config';
import { AssistantService } from './assistant.service.js';
import { AssistantController } from './assistant.controller.js';

describe('AssistantController', () => {
  it.each(['ADMIN', 'RESPONSABLE', 'SUPERVISEUR', 'AGENT', 'TECHNICIEN'])(
    'passes the authenticated %s role to the assistant',
    async (role) => {
      const assistantService = new AssistantService(new ConfigService());
      const reply = vi
        .spyOn(assistantService, 'reply')
        .mockResolvedValue({ answer: 'OK' });
      const controller = new AssistantController(assistantService);
      const input = { message: 'Question' };

      await controller.chat(input, {
        id: 'user-id',
        email: 'user@peex.example',
        role,
      });

      expect(reply).toHaveBeenCalledWith(input, role);
    },
  );
});
