-- Donnees d'exemple pour l'inventaire PEEX.
-- Les prix sont indicatifs et exprimes en euros; adaptez-les aux achats reels.
-- Les codes de categorie et d'equipement rendent ce script re-executable sans doublons.
-- Pour importer des affectations, renseignez les lignes du bloc import_assignment_rows
-- avec des codes employe/departement/emplacement et un email utilisateur existants.

BEGIN;

INSERT INTO categories (code, name, description)
VALUES
    ('CAT-INFO', 'Informatique', 'Ordinateurs, ecrans et imprimantes'),
    ('CAT-RESEAU', 'Reseau', 'Equipements de reseau'),
    ('CAT-TELEPHONIE', 'Telephonie', 'Telephones professionnels'),
    ('CAT-MOBILIER', 'Mobilier', 'Mobilier de bureau'),
    ('CAT-ELECTRICITE', 'Electricite et securite', 'Onduleurs et equipements de protection'),
    ('CAT-AUDIOVISUEL', 'Audiovisuel', 'Equipements de projection et de presentation')
ON CONFLICT (code) DO NOTHING;

WITH equipment_data (
    code,
    name,
    category_code,
    brand,
    model,
    description,
    acquisition_price
) AS (
    VALUES
        ('IT-001', 'Ordinateur portable', 'CAT-INFO', 'Dell', 'Latitude 5450',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 1200.00::NUMERIC),
        ('IT-002', 'Ecran 24 pouces', 'CAT-INFO', 'HP', 'E24 G5',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 220.00::NUMERIC),
        ('IT-003', 'Imprimante reseau', 'CAT-INFO', 'Brother', 'MFC-L5710DN',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 500.00::NUMERIC),
        ('NET-001', 'Switch 24 ports', 'CAT-RESEAU', 'Cisco', 'CBS350-24T-4G',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 450.00::NUMERIC),
        ('NET-002', 'Point d acces Wi-Fi', 'CAT-RESEAU', 'Ubiquiti', 'UniFi U6+',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 130.00::NUMERIC),
        ('TEL-001', 'Telephone professionnel', 'CAT-TELEPHONIE', 'Samsung', 'Galaxy A55',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 400.00::NUMERIC),
        ('MOB-001', 'Bureau reglable', 'CAT-MOBILIER', NULL::VARCHAR, NULL::VARCHAR,
         'Modele a preciser; prix indicatif.', 350.00::NUMERIC),
        ('MOB-002', 'Chaise ergonomique', 'CAT-MOBILIER', NULL::VARCHAR, NULL::VARCHAR,
         'Modele a preciser; prix indicatif.', 280.00::NUMERIC),
        ('SEC-001', 'Onduleur', 'CAT-ELECTRICITE', 'APC', 'Back-UPS 900VA',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 180.00::NUMERIC),
        ('AV-001', 'Videoprojecteur', 'CAT-AUDIOVISUEL', 'Epson', 'EB-FH52',
         'Prix indicatif; renseigner le numero de serie et la date d acquisition reels.', 900.00::NUMERIC)
)
INSERT INTO equipments (
    code,
    name,
    category_id,
    brand,
    model,
    description,
    acquisition_price,
    operating_status
)
SELECT
    equipment_data.code,
    equipment_data.name,
    categories.id,
    equipment_data.brand,
    equipment_data.model,
    equipment_data.description,
    equipment_data.acquisition_price,
    'FUNCTIONAL'
FROM equipment_data
JOIN categories ON categories.code = equipment_data.category_code
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE import_assignment_rows (
    equipment_code VARCHAR(50) NOT NULL,
    beneficiary_type VARCHAR(20) NOT NULL,
    beneficiary_code VARCHAR(50) NOT NULL,
    assigned_by_email VARCHAR(255) NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL,
    returned_at TIMESTAMPTZ,
    comment TEXT
) ON COMMIT DROP;

-- Exemple a copier puis a renseigner avec des references reelles:
-- INSERT INTO import_assignment_rows
--     (equipment_code, beneficiary_type, beneficiary_code, assigned_by_email,
--      assigned_at, returned_at, comment)
-- VALUES
--     ('IT-001', 'EMPLOYEE', 'MATRICULE-EMPLOYE', 'admin@exemple.tld',
--      '2026-01-15T09:00:00Z', NULL, 'Affectation importee');
-- Autres types possibles: 'DEPARTMENT' avec le code du departement,
-- ou 'LOCATION' avec le code de l'emplacement.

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
            'Import refuse: reference equipement, beneficiaire, utilisateur ou dates invalides.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows
        WHERE returned_at IS NULL
        GROUP BY equipment_code
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Import refuse: plusieurs affectations actives sont declarees pour un equipement.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM import_assignment_rows
        GROUP BY equipment_code, beneficiary_type, beneficiary_code, assigned_at
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Import refuse: une meme affectation apparait plusieurs fois dans le fichier.';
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
                OR (
                    source.beneficiary_type = 'EMPLOYEE'
                    AND employee.status <> 'ACTIVE'
                )
                OR (
                    source.beneficiary_type = 'DEPARTMENT'
                    AND NOT department.active
                )
                OR (
                    source.beneficiary_type = 'LOCATION'
                    AND NOT location.active
                )
                OR EXISTS (
                    SELECT 1
                    FROM assignments AS current_assignment
                    WHERE current_assignment.equipment_id = equipment.id
                        AND current_assignment.status = 'ACTIVE'
                        AND current_assignment.returned_at IS NULL
                        AND NOT (
                            current_assignment.beneficiary_type = source.beneficiary_type
                            AND current_assignment.employee_id IS NOT DISTINCT FROM employee.id
                            AND current_assignment.department_id IS NOT DISTINCT FROM department.id
                            AND current_assignment.location_id IS NOT DISTINCT FROM location.id
                            AND current_assignment.assigned_at = source.assigned_at
                        )
                )
            )
    ) THEN
        RAISE EXCEPTION
            'Import refuse: un equipement actif a deja une affectation ou ne peut pas etre affecte.';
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
        LEFT JOIN users AS assigner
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
            'Import refuse: une affectation deja presente differe des donnees importees.';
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
    equipment_id,
    beneficiary_type,
    employee_id,
    department_id,
    location_id,
    assigned_at,
    returned_at,
    assigned_by,
    status,
    comment
)
SELECT
    resolved.equipment_id,
    resolved.beneficiary_type,
    resolved.employee_id,
    resolved.department_id,
    resolved.location_id,
    resolved.assigned_at,
    resolved.returned_at,
    resolved.assigned_by,
    resolved.status,
    resolved.comment
FROM resolved_assignments AS resolved
WHERE NOT EXISTS (
    SELECT 1
    FROM assignments AS existing
    WHERE existing.equipment_id = resolved.equipment_id
        AND existing.beneficiary_type = resolved.beneficiary_type
        AND existing.employee_id IS NOT DISTINCT FROM resolved.employee_id
        AND existing.department_id IS NOT DISTINCT FROM resolved.department_id
        AND existing.location_id IS NOT DISTINCT FROM resolved.location_id
        AND existing.assigned_at = resolved.assigned_at
);

COMMIT;
