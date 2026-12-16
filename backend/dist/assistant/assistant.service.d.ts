import { ConfigService } from '@nestjs/config';
import type { AssistantChatDto } from './assistant.dto.js';
export declare class AssistantService {
    private readonly config;
    constructor(config: ConfigService);
    reply(input: AssistantChatDto, role: string): Promise<{
        answer: string;
    }>;
}
