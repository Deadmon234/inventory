ALTER TABLE assignments
    ADD CONSTRAINT ck_assignment_beneficiary CHECK (
        (beneficiary_type = 'EMPLOYEE' AND employee_id IS NOT NULL
            AND department_id IS NULL AND location_id IS NULL)
        OR
        (beneficiary_type = 'DEPARTMENT' AND department_id IS NOT NULL
            AND employee_id IS NULL AND location_id IS NULL)
        OR
        (beneficiary_type = 'LOCATION' AND location_id IS NOT NULL
            AND employee_id IS NULL AND department_id IS NULL)
    );

CREATE UNIQUE INDEX uq_assignments_one_active_per_equipment
    ON assignments (equipment_id)
    WHERE status = 'ACTIVE' AND returned_at IS NULL;
