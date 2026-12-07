import { ConfigService } from '@nestjs/config';
export declare class EmailService {
    readonly isConfigured: boolean;
    private readonly transporter;
    private readonly sender;
    private readonly replyTo;
    constructor(config: ConfigService);
    send(recipient: string, subject: string, text: string, html?: string): Promise<void>;
}
