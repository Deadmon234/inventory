import type { Prisma } from '@prisma/client';

export type EmailPurpose =
  | 'PASSWORD_RESET'
  | 'NOTIFICATION'
  | 'WELCOME'
  | 'ACCOUNT_SETUP';

export type QueuedEmail = {
  userId: string | null;
  recipient: string;
  purpose: EmailPurpose;
  deduplicationKey: string;
  subject: string;
  text: string;
  html?: string;
};

export type EmailOutboxTransaction = Pick<
  Prisma.TransactionClient,
  'emailOutbox'
>;
