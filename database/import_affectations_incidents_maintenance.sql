-- Import transactionnel des affectations, incidents et interventions.
-- Renseigner les tables temporaires ci-dessous avec des references existantes.
-- Les emails sont resolus sans tenir compte de la casse et doivent correspondre
-- a un seul compte utilisateur.
-- Les lignes d'exemple sont commentees: aucun enregistrement n'est invente.
-- Les lignes deja presentes et identiques sont ignorees; une reference existante
-- avec un contenu divergent fait echouer toute la transaction.
-- Les imports directs ne reconstruisent pas les evenements historiques d'AuditLog.

BEGIN;

CREATE TEMP TABLE import_assignment_rows (
    equipment_code VARCHAR(50) NOT NULL,
    beneficiary_type VARCHAR(20) NOT NULL,
    beneficiary_code VARCHAR(50) NOT NULL,
    assigned_by_email VARCHAR(255) NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL,
    returned_at TIMESTAMPTZ,
    comment TEXT
) ON COMMIT DROP;

CREATE TEMP TABLE import_incident_rows (
    reference VARCHAR(50) NOT NULL,
    equipment_code VARCHAR(50) NOT NULL,
    reported_by_email VARCHAR(255) NOT NULL,
    technician_email VARCHAR(255),
    reported_at TIMESTAMPTZ NOT NULL,
    problem_type VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL
) ON COMMIT DROP;

CREATE TEMP TABLE import_maintenance_rows (
    reference VARCHAR(50) NOT NULL,
    equipment_code VARCHAR(50) NOT NULL,
    incident_reference VARCHAR(50),
    technician_email VARCHAR(255) NOT NULL,
    planned_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    intervention_type VARCHAR(150) NOT NULL,
    diagnosis TEXT,
    actions TEXT,
    replaced_parts TEXT,
    repair_cost NUMERIC(15, 2),
    result VARCHAR(30),
    status VARCHAR(20) NOT NULL,
    comment TEXT
) ON COMMIT DROP;

-- Affectation: beneficiary_type = EMPLOYEE, DEPARTMENT ou LOCATION.
-- beneficiary_code = matricule ou code de la reference correspondante.
-- INSERT INTO import_assignment_rows
--     (equipment_code, beneficiary_type, beneficiary_code, assigned_by_email,
--      assigned_at, returned_at, comment)
-- VALUES
--     ('CODE-EQUIPEMENT', 'EMPLOYEE', 'MATRICULE-EXISTANT',
--      'admin@existant.tld', '2026-01-15T09:00:00Z', NULL, 'Commentaire');

-- Incident: reference stable de la source; le declarant doit deja exister.
-- Le technicien est facultatif et doit appartenir au role TECHNICIEN.
-- Valeurs priority: LOW, MEDIUM, HIGH, URGENT.
-- Valeurs status: NEW, DIAGNOSIS, WAITING_PARTS, RESOLVED, CLOSED.
-- INSERT INTO import_incident_rows
--     (reference, equipment_code, reported_by_email, technician_email,
--      reported_at, problem_type, description, priority, status)
-- VALUES
--     ('INC-SOURCE-001', 'CODE-EQUIPEMENT', 'declarant@existant.tld',
--      'technicien@existant.tld', '2026-01-20T10:00:00Z',
--      'Type de panne', 'Description de la panne', 'MEDIUM', 'NEW');

-- Maintenance: reference stable de la source; technician_email doit designer
-- un utilisateur existant du role TECHNICIEN. incident_reference est facultatif
-- et, si fourni, doit concerner le meme equipement.
-- Valeurs status: PLANNED, IN_PROGRESS, COMPLETED, CANCELLED.
-- PLANNED exige planned_at; COMPLETED exige ended_at; CANCELLED exige cancelled_at.
-- INSERT INTO import_maintenance_rows
--     (reference, equipment_code, incident_reference, technician_email,
--      planned_at, started_at, ended_at, cancelled_at, intervention_type,
--      diagnosis, actions, replaced_parts, repair_cost, result, status, comment)
-- VALUES
--     ('MAI-SOURCE-001', 'CODE-EQUIPEMENT', 'INC-SOURCE-001',
--      'technicien@existant.tld', '2026-01-21T09:00:00Z', NULL, NULL, NULL,
--      'Type d''intervention', NULL, NULL, NULL, NULL, NULL, 'PLANNED',
--      'Commentaire');

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows AS source
        LEFT JOIN equipments AS equipment
            ON equipment.code = source.equipment_code
        LEFT JOIN users AS assigner
            ON lower(assigner.email) = lower(source.assigned_by_email)
        LEFT JOIN employees AS employee
            ON source.beneficiary_type = 'EMPLOYEE'
            AND employee.matricule = source.beneficiary_code
        LEFT JOIN departments AS department
            ON source.beneficiary_type = 'DEPARTMENT'
            AND department.code = source.beneficiary_code
        LEFT JOIN locations AS location
            ON source.beneficiary_type = 'LOCATION'
            AND location.code = source.beneficiary_code
        WHERE equipment.id IS NULL
            OR assigner.id IS NULL
            OR (
                SELECT count(*)
                FROM users AS matched_user
                WHERE lower(matched_user.email) = lower(source.assigned_by_email)
            ) <> 1
            OR CASE source.beneficiary_type
                WHEN 'EMPLOYEE' THEN employee.id IS NULL
                WHEN 'DEPARTMENT' THEN department.id IS NULL
                WHEN 'LOCATION' THEN location.id IS NULL
                ELSE TRUE
            END
            OR (source.returned_at IS NOT NULL
                AND source.returned_at < source.assigned_at)
    ) THEN
        RAISE EXCEPTION
            'Import refuse: reference affectation, utilisateur ou dates invalides.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows
        WHERE returned_at IS NULL
        GROUP BY equipment_code
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Import refuse: plusieurs affectations actives pour un equipement.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows
        GROUP BY equipment_code, beneficiary_type, beneficiary_code, assigned_at
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Import refuse: affectation dupliquee dans les lignes source.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows AS source
        JOIN equipments AS equipment ON equipment.code = source.equipment_code
        LEFT JOIN employees AS employee
            ON source.beneficiary_type = 'EMPLOYEE'
            AND employee.matricule = source.beneficiary_code
        LEFT JOIN departments AS department
            ON source.beneficiary_type = 'DEPARTMENT'
            AND department.code = source.beneficiary_code
        LEFT JOIN locations AS location
            ON source.beneficiary_type = 'LOCATION'
            AND location.code = source.beneficiary_code
        WHERE source.returned_at IS NULL
            AND (
                equipment.administrative_status <> 'ACTIVE'
                OR equipment.operating_status <> 'FUNCTIONAL'
                OR (source.beneficiary_type = 'EMPLOYEE'
                    AND employee.status <> 'ACTIVE')
                OR (source.beneficiary_type = 'DEPARTMENT'
                    AND NOT department.active)
                OR (source.beneficiary_type = 'LOCATION'
                    AND NOT location.active)
                OR EXISTS (
                    SELECT 1
                    FROM assignments AS current_assignment
                    WHERE current_assignment.equipment_id = equipment.id
                        AND current_assignment.status = 'ACTIVE'
                        AND current_assignment.returned_at IS NULL
                        AND NOT (
                            current_assignment.beneficiary_type = source.beneficiary_type
                            AND current_assignment.employee_id
                                IS NOT DISTINCT FROM employee.id
                            AND current_assignment.department_id
                                IS NOT DISTINCT FROM department.id
                            AND current_assignment.location_id
                                IS NOT DISTINCT FROM location.id
                            AND current_assignment.assigned_at = source.assigned_at
                        )
                )
            )
    ) THEN
        RAISE EXCEPTION
            'Import refuse: equipement ou beneficiaire inactif, ou affectation active conflictuelle.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows AS source
        JOIN equipments AS equipment ON equipment.code = source.equipment_code
        LEFT JOIN employees AS employee
            ON source.beneficiary_type = 'EMPLOYEE'
            AND employee.matricule = source.beneficiary_code
        LEFT JOIN departments AS department
            ON source.beneficiary_type = 'DEPARTMENT'
            AND department.code = source.beneficiary_code
        LEFT JOIN locations AS location
            ON source.beneficiary_type = 'LOCATION'
            AND location.code = source.beneficiary_code
        JOIN users AS assigner
            ON lower(assigner.email) = lower(source.assigned_by_email)
        JOIN assignments AS existing
            ON existing.equipment_id = equipment.id
            AND existing.beneficiary_type = source.beneficiary_type
            AND existing.employee_id IS NOT DISTINCT FROM employee.id
            AND existing.department_id IS NOT DISTINCT FROM department.id
            AND existing.location_id IS NOT DISTINCT FROM location.id
            AND existing.assigned_at = source.assigned_at
        WHERE existing.returned_at IS DISTINCT FROM source.returned_at
            OR existing.status IS DISTINCT FROM
                CASE WHEN source.returned_at IS NULL THEN 'ACTIVE' ELSE 'RETURNED' END
            OR existing.comment IS DISTINCT FROM NULLIF(btrim(source.comment), '')
            OR existing.assigned_by <> assigner.id
    ) THEN
        RAISE EXCEPTION
            'Import refuse: affectation existante avec des donnees differentes.';
    END IF;
END;
$$;

WITH resolved_assignments AS (
    SELECT
        equipment.id AS equipment_id,
        source.beneficiary_type,
        CASE WHEN source.beneficiary_type = 'EMPLOYEE' THEN employee.id END AS employee_id,
        CASE WHEN source.beneficiary_type = 'DEPARTMENT' THEN department.id END AS department_id,
        CASE WHEN source.beneficiary_type = 'LOCATION' THEN location.id END AS location_id,
        source.assigned_at,
        source.returned_at,
        assigner.id AS assigned_by,
        CASE WHEN source.returned_at IS NULL THEN 'ACTIVE' ELSE 'RETURNED' END AS status,
        NULLIF(btrim(source.comment), '') AS comment
    FROM import_assignment_rows AS source
    JOIN equipments AS equipment ON equipment.code = source.equipment_code
    JOIN users AS assigner ON lower(assigner.email) = lower(source.assigned_by_email)
    LEFT JOIN employees AS employee
        ON source.beneficiary_type = 'EMPLOYEE'
        AND employee.matricule = source.beneficiary_code
    LEFT JOIN departments AS department
        ON source.beneficiary_type = 'DEPARTMENT'
        AND department.code = source.beneficiary_code
    LEFT JOIN locations AS location
        ON source.beneficiary_type = 'LOCATION'
        AND location.code = source.beneficiary_code
)
INSERT INTO assignments (
    equipment_id, beneficiary_type, employee_id, department_id, location_id,
    assigned_at, returned_at, assigned_by, status, comment
)
SELECT
    source.equipment_id, source.beneficiary_type, source.employee_id,
    source.department_id, source.location_id, source.assigned_at,
    source.returned_at, source.assigned_by, source.status, source.comment
FROM resolved_assignments AS source
WHERE NOT EXISTS (
    SELECT 1
    FROM assignments AS existing
    WHERE existing.equipment_id = source.equipment_id
        AND existing.beneficiary_type = source.beneficiary_type
        AND existing.employee_id IS NOT DISTINCT FROM source.employee_id
        AND existing.department_id IS NOT DISTINCT FROM source.department_id
        AND existing.location_id IS NOT DISTINCT FROM source.location_id
        AND existing.assigned_at = source.assigned_at
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM import_incident_rows AS source
        LEFT JOIN equipments AS equipment
            ON equipment.code = source.equipment_code
        LEFT JOIN users AS reporter
            ON lower(reporter.email) = lower(source.reported_by_email)
        LEFT JOIN users AS technician
            ON lower(technician.email) = lower(NULLIF(btrim(source.technician_email), ''))
        LEFT JOIN roles AS technician_role
            ON technician_role.id = technician.role_id
        WHERE equipment.id IS NULL
            OR reporter.id IS NULL
            OR (
                SELECT count(*)
                FROM users AS matched_reporter
                WHERE lower(matched_reporter.email) = lower(source.reported_by_email)
            ) <> 1
            OR length(btrim(source.reference)) = 0
            OR source.reference <> btrim(source.reference)
            OR length(source.reference) > 50
            OR length(btrim(source.problem_type)) = 0
            OR length(source.problem_type) > 150
            OR length(btrim(source.description)) = 0
            OR source.priority NOT IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
            OR source.status NOT IN ('NEW', 'DIAGNOSIS', 'WAITING_PARTS', 'RESOLVED', 'CLOSED')
            OR (
                NULLIF(btrim(source.technician_email), '') IS NOT NULL
                AND (
                    technician.id IS NULL
                    OR technician_role.name <> 'TECHNICIEN'
                    OR (
                        SELECT count(*)
                        FROM users AS matched_technician
                        WHERE lower(matched_technician.email)
                            = lower(NULLIF(btrim(source.technician_email), ''))
                    ) <> 1
                )
            )
    ) THEN
        RAISE EXCEPTION
            'Import refuse: incident avec reference, equipement, compte ou statut invalide.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_incident_rows
        GROUP BY reference
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Import refuse: reference incident dupliquee dans les lignes source.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_incident_rows AS source
        JOIN incidents AS existing ON existing.reference = source.reference
        JOIN equipments AS equipment ON equipment.code = source.equipment_code
        JOIN users AS reporter
            ON lower(reporter.email) = lower(source.reported_by_email)
        LEFT JOIN users AS technician
            ON lower(technician.email) = lower(NULLIF(btrim(source.technician_email), ''))
        WHERE existing.equipment_id <> equipment.id
            OR existing.reported_by <> reporter.id
            OR existing.technician_id IS DISTINCT FROM technician.id
            OR existing.reported_at <> source.reported_at
            OR existing.problem_type <> btrim(source.problem_type)
            OR existing.description <> btrim(source.description)
            OR existing.priority <> source.priority
            OR existing.status <> source.status
    ) THEN
        RAISE EXCEPTION 'Import refuse: reference incident deja utilisee avec des donnees differentes.';
    END IF;
END;
$$;

INSERT INTO incidents (
    reference, equipment_id, reported_by, technician_id, reported_at,
    problem_type, description, priority, status
)
SELECT
    btrim(source.reference),
    equipment.id,
    reporter.id,
    technician.id,
    source.reported_at,
    btrim(source.problem_type),
    btrim(source.description),
    source.priority,
    source.status
FROM import_incident_rows AS source
JOIN equipments AS equipment ON equipment.code = source.equipment_code
JOIN users AS reporter ON lower(reporter.email) = lower(source.reported_by_email)
LEFT JOIN users AS technician
    ON lower(technician.email) = lower(NULLIF(btrim(source.technician_email), ''))
WHERE NOT EXISTS (
    SELECT 1 FROM incidents AS existing
    WHERE existing.reference = btrim(source.reference)
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM import_maintenance_rows AS source
        LEFT JOIN equipments AS equipment
            ON equipment.code = source.equipment_code
        LEFT JOIN users AS technician
            ON lower(technician.email) = lower(source.technician_email)
        LEFT JOIN roles AS technician_role
            ON technician_role.id = technician.role_id
        LEFT JOIN incidents AS incident
            ON incident.reference = NULLIF(btrim(source.incident_reference), '')
        WHERE equipment.id IS NULL
            OR technician.id IS NULL
            OR technician_role.name <> 'TECHNICIEN'
            OR (
                SELECT count(*)
                FROM users AS matched_technician
                WHERE lower(matched_technician.email) = lower(source.technician_email)
            ) <> 1
            OR length(btrim(source.reference)) = 0
            OR source.reference <> btrim(source.reference)
            OR length(source.reference) > 50
            OR length(btrim(source.intervention_type)) = 0
            OR length(source.intervention_type) > 150
            OR (source.result IS NOT NULL AND length(source.result) > 30)
            OR (source.repair_cost IS NOT NULL AND source.repair_cost < 0)
            OR source.status NOT IN ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')
            OR (NULLIF(btrim(source.incident_reference), '') IS NOT NULL
                AND (
                incident.id IS NULL OR incident.equipment_id <> equipment.id
                )
            )
            OR (source.status = 'PLANNED' AND (
                source.planned_at IS NULL
                OR source.started_at IS NOT NULL
                OR source.ended_at IS NOT NULL
                OR source.cancelled_at IS NOT NULL
            ))
            OR (source.status = 'IN_PROGRESS' AND (
                source.ended_at IS NOT NULL OR source.cancelled_at IS NOT NULL
            ))
            OR (source.status = 'COMPLETED' AND (
                source.ended_at IS NULL OR source.cancelled_at IS NOT NULL
            ))
            OR (source.status = 'CANCELLED' AND (
                source.cancelled_at IS NULL OR source.ended_at IS NOT NULL
            ))
            OR (source.started_at IS NOT NULL AND source.ended_at IS NOT NULL
                AND source.ended_at < source.started_at)
            OR (source.started_at IS NOT NULL AND source.cancelled_at IS NOT NULL
                AND source.cancelled_at < source.started_at)
    ) THEN
        RAISE EXCEPTION
            'Import refuse: maintenance avec reference, equipement, incident, technicien, dates ou statut invalide.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_maintenance_rows
        GROUP BY reference
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Import refuse: reference maintenance dupliquee dans les lignes source.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_maintenance_rows AS source
        JOIN maintenance_records AS existing
            ON existing.reference = btrim(source.reference)
        JOIN equipments AS equipment ON equipment.code = source.equipment_code
        LEFT JOIN incidents AS incident
            ON incident.reference = NULLIF(btrim(source.incident_reference), '')
        JOIN users AS technician
            ON lower(technician.email) = lower(source.technician_email)
        WHERE existing.equipment_id <> equipment.id
            OR existing.incident_id IS DISTINCT FROM incident.id
            OR existing.technician_id <> technician.id
            OR existing.planned_at IS DISTINCT FROM source.planned_at
            OR existing.started_at IS DISTINCT FROM source.started_at
            OR existing.ended_at IS DISTINCT FROM source.ended_at
            OR existing.cancelled_at IS DISTINCT FROM source.cancelled_at
            OR existing.intervention_type <> btrim(source.intervention_type)
            OR existing.diagnosis IS DISTINCT FROM NULLIF(btrim(source.diagnosis), '')
            OR existing.actions IS DISTINCT FROM NULLIF(btrim(source.actions), '')
            OR existing.replaced_parts IS DISTINCT FROM NULLIF(btrim(source.replaced_parts), '')
            OR existing.repair_cost IS DISTINCT FROM source.repair_cost
            OR existing.result IS DISTINCT FROM NULLIF(btrim(source.result), '')
            OR existing.status <> source.status
            OR existing.comment IS DISTINCT FROM NULLIF(btrim(source.comment), '')
    ) THEN
        RAISE EXCEPTION
            'Import refuse: reference maintenance deja utilisee avec des donnees differentes.';
    END IF;
END;
$$;

INSERT INTO maintenance_records (
    reference, equipment_id, incident_id, technician_id, planned_at, started_at,
    ended_at, cancelled_at, intervention_type, diagnosis, actions, replaced_parts,
    repair_cost, result, status, comment
)
SELECT
    btrim(source.reference),
    equipment.id,
    incident.id,
    technician.id,
    source.planned_at,
    source.started_at,
    source.ended_at,
    source.cancelled_at,
    btrim(source.intervention_type),
    NULLIF(btrim(source.diagnosis), ''),
    NULLIF(btrim(source.actions), ''),
    NULLIF(btrim(source.replaced_parts), ''),
    source.repair_cost,
    NULLIF(btrim(source.result), ''),
    source.status,
    NULLIF(btrim(source.comment), '')
FROM import_maintenance_rows AS source
JOIN equipments AS equipment ON equipment.code = source.equipment_code
LEFT JOIN incidents AS incident
    ON incident.reference = NULLIF(btrim(source.incident_reference), '')
JOIN users AS technician
    ON lower(technician.email) = lower(source.technician_email)
WHERE NOT EXISTS (
    SELECT 1
    FROM maintenance_records AS existing
    WHERE existing.reference = btrim(source.reference)
);

COMMIT;
