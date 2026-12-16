import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AssistantChatDto } from './assistant.dto.js';
import { AssistantService } from './assistant.service.js';
export declare class AssistantController {
    private readonly assistantService;
    constructor(assistantService: AssistantService);
    chat(input: AssistantChatDto, user: AuthenticatedUser): Promise<{
        answer: string;
    }>;
}
