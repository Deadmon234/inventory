ALTER TABLE "notifications"
ADD COLUMN "archived_at" TIMESTAMPTZ(6),
ADD COLUMN "is_favorite" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

CREATE INDEX "idx_notifications_user_deleted_archived_created"
ON "notifications"("user_id", "deleted_at", "archived_at", "created_at");

CREATE INDEX "idx_notifications_user_deleted_favorite_created"
ON "notifications"("user_id", "deleted_at", "is_favorite", "created_at");
