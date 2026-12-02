import { ConfigService } from '@nestjs/config';
export declare class EmailService {
    readonly isConfigured: boolean;
    private readonly transporter;
    private readonly sender;
    constructor(config: ConfigService);
    send(recipient: string, subject: string, text: string): Promise<void>;
}
