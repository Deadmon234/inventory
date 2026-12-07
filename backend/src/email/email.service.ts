import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  readonly isConfigured: boolean;
  private readonly transporter: Transporter | null;
  private readonly sender: string;
  private readonly replyTo: string | undefined;

  // Valide les paramètres SMTP et construit le transport s’il peut envoyer des messages.
  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST')?.trim();
    const sender = config.get<string>('MAIL_FROM')?.trim();
    const replyTo = config.get<string>('MAIL_REPLY_TO')?.trim();
    const username = config.get<string>('SMTP_USER')?.trim();
    const password = config.get<string>('SMTP_PASSWORD');
    const portValue = config.get<string>('SMTP_PORT') ?? '587';
    const port = Number(portValue);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('SMTP_PORT must be an integer between 1 and 65535.');
    }
    if (Boolean(username) !== Boolean(password)) {
      throw new Error('SMTP_USER and SMTP_PASSWORD must be set together.');
    }

    this.sender = sender ?? '';
    this.replyTo = replyTo || undefined;
    this.isConfigured = Boolean(host && sender);
    this.transporter =
      host && sender
        ? createTransport({
            host,
            port,
            secure: config.get<string>('SMTP_SECURE') === 'true',
            ...(username && password
              ? { auth: { user: username, pass: password } }
              : {}),
          })
        : null;
  }

  // Envoie le message texte et, si fourni, son contenu HTML de marque.
  async send(
    recipient: string,
    subject: string,
    text: string,
    html?: string,
  ): Promise<void> {
    if (!this.transporter || !this.isConfigured) {
      throw new Error('SMTP is not configured.');
    }

    await this.transporter.sendMail({
      from: this.sender,
      to: recipient,
      subject,
      text,
      ...(html ? { html } : {}),
      ...(this.replyTo ? { replyTo: this.replyTo } : {}),
    });
  }
}
