ALTER TABLE "email_outbox"
ALTER COLUMN "user_id" DROP NOT NULL;

ALTER TABLE "email_outbox"
ADD COLUMN "html" TEXT;
