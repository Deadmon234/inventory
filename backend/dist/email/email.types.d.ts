import type { Prisma } from '@prisma/client';
export type EmailPurpose = 'PASSWORD_RESET' | 'NOTIFICATION';
export type QueuedEmail = {
    userId: string;
    recipient: string;
    purpose: EmailPurpose;
    deduplicationKey: string;
    subject: string;
    text: string;
};
export type EmailOutboxTransaction = Pick<Prisma.TransactionClient, 'emailOutbox'>;
