CREATE TABLE "app_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "organization_name" VARCHAR(150) NOT NULL DEFAULT 'PEEX Exchange',
    "support_email" VARCHAR(255) NOT NULL DEFAULT 'support@peex.example',
    "currency" VARCHAR(3) NOT NULL DEFAULT 'XOF',
    "time_zone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Abidjan',
    "notifications_enabled" BOOLEAN NOT NULL DEFAULT true,
    "maintenance_alerts" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "app_settings_singleton_check" CHECK ("id" = 1)
);

INSERT INTO "app_settings" ("id") VALUES (1);
