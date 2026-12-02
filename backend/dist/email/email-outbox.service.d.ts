import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from './email.service.js';
import type { EmailOutboxTransaction, QueuedEmail } from './email.types.js';
export declare class EmailOutboxService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly email;
    private readonly logger;
    private timer;
    private processing;
    constructor(prisma: PrismaService, email: EmailService);
    onModuleInit(): void;
    onModuleDestroy(): void;
    enqueue(transaction: EmailOutboxTransaction, messages: QueuedEmail[]): Promise<void>;
    processPending(): Promise<void>;
}
