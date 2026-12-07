ALTER TABLE "equipments"
RENAME COLUMN "supplier" TO "owner";

CREATE TABLE "equipment_characteristics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "equipment_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "value" VARCHAR(1000) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equipment_characteristics_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "equipment_characteristics_equipment_id_fkey"
        FOREIGN KEY ("equipment_id") REFERENCES "equipments"("id")
        ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX "uq_equipment_characteristics_equipment_name"
ON "equipment_characteristics"("equipment_id", "name");
