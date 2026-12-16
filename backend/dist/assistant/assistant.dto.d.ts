export declare class AssistantHistoryMessageDto {
    role: 'user' | 'assistant';
    content: string;
}
export declare class AssistantChatDto {
    message: string;
    history?: AssistantHistoryMessageDto[];
}
