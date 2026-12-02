-- Donnees de demonstration PEEX Inventory.
-- Executer apres les migrations et le seed des roles.
-- Requiert au moins un utilisateur ADMIN actif et un utilisateur TECHNICIEN actif.
-- Les codes DEMO-* peuvent etre reutilises: les lignes deja presentes ne sont pas ecrasees.

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users AS app_user
        JOIN roles AS role ON role.id = app_user.role_id
        WHERE role.name = 'ADMIN' AND app_user.active
    ) THEN
        RAISE EXCEPTION
            'Donnees demo non inserees: creer d''abord un utilisateur ADMIN actif.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM users AS app_user
        JOIN roles AS role ON role.id = app_user.role_id
        WHERE role.name = 'TECHNICIEN' AND app_user.active
    ) THEN
        RAISE EXCEPTION
            'Donnees demo non inserees: creer d''abord un utilisateur TECHNICIEN actif.';
    END IF;
END;
$$;

INSERT INTO categories (code, name, description)
VALUES
    ('DEMO-INFO', 'Informatique (demo)', 'Categorie utilisee par les donnees de demonstration'),
    ('DEMO-IMPR', 'Impression (demo)', 'Categorie utilisee par les donnees de demonstration')
ON CONFLICT (code) DO NOTHING;

INSERT INTO departments (code, name, description)
VALUES ('DEMO-DIR', 'Direction (demo)', 'Departement de demonstration')
ON CONFLICT (code) DO NOTHING;

INSERT INTO locations (code, name, description)
VALUES ('DEMO-BUREAU', 'Bureau principal (demo)', 'Emplacement de demonstration')
ON CONFLICT (code) DO NOTHING;

INSERT INTO employees (matricule, firstname, lastname, email, department_id, position)
SELECT
    'DEMO-EMP-001',
    'Alex',
    'Martin',
    'alex.martin.demo@example.invalid',
    department.id,
    'Responsable (demo)'
FROM departments AS department
WHERE department.code = 'DEMO-DIR'
ON CONFLICT (matricule) DO NOTHING;

INSERT INTO equipments (
    code, name, category_id, brand, model, description, acquisition_date,
    acquisition_price, operating_status, administrative_status, department_id,
    location_id, comment
)
SELECT
    demo.code,
    demo.name,
    category.id,
    demo.brand,
    demo.model,
    demo.description,
    demo.acquisition_date,
    demo.acquisition_price,
    demo.operating_status,
    'ACTIVE',
    department.id,
    location.id,
    'Donnee de demonstration; aucun numero de serie reel.'
FROM (
    VALUES
        ('DEMO-PC-001', 'Ordinateur portable demo', 'DEMO-INFO', 'Dell', 'Latitude 5450',
         'Equipement attribue a un employe de demonstration.', DATE '2025-02-10',
         1200.00::NUMERIC, 'FUNCTIONAL'),
        ('DEMO-PRN-001', 'Imprimante demo', 'DEMO-IMPR', 'Brother', 'MFC-L5710DN',
         'Equipement avec incident ouvert et intervention en cours.', DATE '2024-09-15',
         500.00::NUMERIC, 'MAINTENANCE'),
        ('DEMO-SW-001', 'Switch reseau demo', 'DEMO-INFO', 'Cisco', 'CBS350-24T-4G',
         'Equipement avec incident ouvert et intervention planifiee.', DATE '2025-05-20',
         450.00::NUMERIC, 'DEFECTIVE')
) AS demo(
    code, name, category_code, brand, model, description, acquisition_date,
    acquisition_price, operating_status
)
JOIN categories AS category ON category.code = demo.category_code
JOIN departments AS department ON department.code = 'DEMO-DIR'
JOIN locations AS location ON location.code = 'DEMO-BUREAU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO assignments (
    equipment_id, beneficiary_type, employee_id, assigned_at, assigned_by,
    status, comment
)
SELECT
    equipment.id,
    'EMPLOYEE',
    employee.id,
    TIMESTAMPTZ '2026-11-20 09:00:00+01',
    admin.id,
    'ACTIVE',
    'Affectation de demonstration.'
FROM equipments AS equipment
JOIN employees AS employee ON employee.matricule = 'DEMO-EMP-001'
JOIN users AS admin ON admin.id = (
    SELECT app_user.id
    FROM users AS app_user
    JOIN roles AS role ON role.id = app_user.role_id
    WHERE role.name = 'ADMIN' AND app_user.active
    ORDER BY app_user.id
    LIMIT 1
)
WHERE equipment.code = 'DEMO-PC-001'
  AND NOT EXISTS (
      SELECT 1
      FROM assignments AS existing
      WHERE existing.equipment_id = equipment.id
        AND existing.status = 'ACTIVE'
        AND existing.returned_at IS NULL
  );

INSERT INTO incidents (
    reference, equipment_id, reported_by, technician_id, reported_at,
    problem_type, description, priority, status
)
SELECT
    demo.reference,
    equipment.id,
    admin.id,
    technician.id,
    demo.reported_at,
    demo.problem_type,
    demo.description,
    demo.priority,
    demo.status
FROM (
    VALUES
        ('DEMO-INC-001', 'DEMO-PRN-001', TIMESTAMPTZ '2026-11-24 10:30:00+01',
         'Bourrage papier', 'L''imprimante se bloque pendant les impressions.', 'HIGH', 'DIAGNOSIS'),
        ('DEMO-INC-002', 'DEMO-SW-001', TIMESTAMPTZ '2026-11-25 14:15:00+01',
         'Perte de connexion', 'Plusieurs ports du switch ne detectent plus les appareils.', 'MEDIUM', 'NEW')
) AS demo(reference, equipment_code, reported_at, problem_type, description, priority, status)
JOIN equipments AS equipment ON equipment.code = demo.equipment_code
JOIN users AS admin ON admin.id = (
    SELECT app_user.id
    FROM users AS app_user
    JOIN roles AS role ON role.id = app_user.role_id
    WHERE role.name = 'ADMIN' AND app_user.active
    ORDER BY app_user.id
    LIMIT 1
)
JOIN users AS technician ON technician.id = (
    SELECT app_user.id
    FROM users AS app_user
    JOIN roles AS role ON role.id = app_user.role_id
    WHERE role.name = 'TECHNICIEN' AND app_user.active
    ORDER BY app_user.id
    LIMIT 1
)
ON CONFLICT (reference) DO NOTHING;

INSERT INTO maintenance_records (
    reference, equipment_id, incident_id, technician_id, planned_at, started_at,
    intervention_type, diagnosis, actions, status, comment
)
SELECT
    demo.reference,
    equipment.id,
    incident.id,
    technician.id,
    demo.planned_at,
    demo.started_at,
    demo.intervention_type,
    demo.diagnosis,
    demo.actions,
    demo.status,
    demo.comment
FROM (
    VALUES
        ('DEMO-MAI-001', 'DEMO-PRN-001', 'DEMO-INC-001',
         CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '2 hours',
         'Reparation', 'Rouleau entraineur encrasse.', 'Nettoyage et verification du chemin papier.',
         'IN_PROGRESS', 'Intervention de demonstration en cours.'),
        ('DEMO-MAI-002', 'DEMO-SW-001', 'DEMO-INC-002',
         CURRENT_TIMESTAMP + INTERVAL '2 days', NULL,
         'Diagnostic reseau', NULL, NULL,
         'PLANNED', 'Intervention de demonstration planifiee.')
) AS demo(
    reference, equipment_code, incident_reference, planned_at, started_at,
    intervention_type, diagnosis, actions, status, comment
)
JOIN equipments AS equipment ON equipment.code = demo.equipment_code
JOIN incidents AS incident ON incident.reference = demo.incident_reference
JOIN users AS technician ON technician.id = (
    SELECT app_user.id
    FROM users AS app_user
    JOIN roles AS role ON role.id = app_user.role_id
    WHERE role.name = 'TECHNICIEN' AND app_user.active
    ORDER BY app_user.id
    LIMIT 1
)
ON CONFLICT (reference) DO NOTHING;

COMMIT;

-- Ce script ajoute un equipement attribue, deux incidents ouverts,
-- une intervention en cours et une intervention planifiee.
-- Les donnees sont visibles dans les pages Affectations, Incidents et Maintenance.
