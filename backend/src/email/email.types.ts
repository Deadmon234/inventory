import type { Prisma } from '@prisma/client';

// Motifs de livraison pris en charge par la file persistante.
export type EmailPurpose =
  | 'PASSWORD_RESET'
  | 'NOTIFICATION'
  | 'WELCOME'
  | 'ACCOUNT_SETUP';

// Contenu d’un e-mail à insérer dans la file après validation métier.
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
