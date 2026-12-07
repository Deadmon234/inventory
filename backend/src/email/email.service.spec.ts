import type { ConfigService } from '@nestjs/config';
import { EmailService } from './email.service.js';

const mocks = vi.hoisted(() => {
  const sendMail = vi.fn();
  return {
    sendMail,
    createTransport: vi.fn(() => ({ sendMail })),
  };
});

vi.mock('nodemailer', () => ({
  createTransport: mocks.createTransport,
}));

describe('EmailService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sendMail.mockResolvedValue(undefined);
  });

  function createConfig(values: Record<string, string>) {
    return {
      get: (key: string) => values[key],
    } as unknown as ConfigService;
  }

  it('sets the configured reply-to address on outgoing messages', async () => {
    const service = new EmailService(
      createConfig({
        SMTP_HOST: 'smtp.example.test',
        SMTP_PORT: '587',
        SMTP_SECURE: 'false',
        MAIL_FROM: 'PEEX Inventory <noreply@example.test>',
        MAIL_REPLY_TO: 'support@example.test',
      }),
    );

    await service.send('user@example.test', 'Incident', 'Message');

    expect(mocks.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.test',
        replyTo: 'support@example.test',
      }),
    );
  });

  it('omits reply-to when it is not configured', async () => {
    const service = new EmailService(
      createConfig({
        SMTP_HOST: 'smtp.example.test',
        SMTP_PORT: '587',
        SMTP_SECURE: 'false',
        MAIL_FROM: 'PEEX Inventory <noreply@example.test>',
      }),
    );

    await service.send('user@example.test', 'Incident', 'Message');

    expect(mocks.sendMail).toHaveBeenCalledWith(
      expect.not.objectContaining({ replyTo: expect.anything() }),
    );
  });

  it('sends branded HTML when supplied', async () => {
    const service = new EmailService(
      createConfig({
        SMTP_HOST: 'smtp.example.test',
        SMTP_PORT: '587',
        SMTP_SECURE: 'false',
        MAIL_FROM: 'PEEX Inventory <noreply@example.test>',
      }),
    );

    await service.send(
      'user@example.test',
      'Bienvenue',
      'Texte de bienvenue',
      '<h1>Bienvenue</h1>',
    );

    expect(mocks.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Texte de bienvenue',
        html: '<h1>Bienvenue</h1>',
      }),
    );
  });
});
