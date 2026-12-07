ALTER TABLE "users" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "departments" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "employees" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "categories" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "locations" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "equipments" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "assignments" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "incidents" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "maintenance_records" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);

CREATE INDEX "idx_users_deleted_at" ON "users"("deleted_at");
CREATE INDEX "idx_departments_deleted_at" ON "departments"("deleted_at");
CREATE INDEX "idx_employees_deleted_at" ON "employees"("deleted_at");
CREATE INDEX "idx_categories_deleted_at" ON "categories"("deleted_at");
CREATE INDEX "idx_locations_deleted_at" ON "locations"("deleted_at");
CREATE INDEX "idx_equipments_deleted_at" ON "equipments"("deleted_at");
CREATE INDEX "idx_assignments_deleted_at" ON "assignments"("deleted_at");
CREATE INDEX "idx_incidents_deleted_at" ON "incidents"("deleted_at");
CREATE INDEX "idx_maintenance_records_deleted_at"
ON "maintenance_records"("deleted_at");
