ALTER TABLE maintenance_records
    ADD COLUMN reference VARCHAR(50),
    ADD COLUMN planned_at TIMESTAMPTZ(6),
    ADD COLUMN cancelled_at TIMESTAMPTZ(6),
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PLANNED';

ALTER TABLE maintenance_records
    ALTER COLUMN started_at DROP NOT NULL;

UPDATE maintenance_records
SET
    reference = 'MAI-' || to_char(created_at AT TIME ZONE 'UTC', 'YYYY') || '-'
        || upper(replace(id::text, '-', '')),
    status = CASE
        WHEN ended_at IS NULL THEN 'IN_PROGRESS'
        ELSE 'COMPLETED'
    END;

ALTER TABLE maintenance_records
    ALTER COLUMN reference SET NOT NULL;

CREATE UNIQUE INDEX maintenance_records_reference_key
    ON maintenance_records(reference);

CREATE INDEX idx_maintenance_status_planned_at
    ON maintenance_records(status, planned_at);

CREATE INDEX idx_maintenance_technician_status
    ON maintenance_records(technician_id, status);
