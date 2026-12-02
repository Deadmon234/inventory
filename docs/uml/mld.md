# Modele logique de donnees

## Tables principales

| Table | Cle primaire | Cles etrangeres principales |
|---|---|---|
| `roles` | `id` | - |
| `users` | `id` | `role_id -> roles.id` |
| `departments` | `id` | `responsible_id -> employees.id` |
| `employees` | `id` | `department_id -> departments.id` |
| `categories` | `id` | - |
| `locations` | `id` | `parent_id -> locations.id` |
| `equipments` | `id` | `category_id`, `department_id`, `location_id` |
| `assignments` | `id` | `equipment_id`, `employee_id`, `department_id`, `location_id`, `assigned_by` |
| `incidents` | `id` | `equipment_id`, `reported_by`, `technician_id` |
| `maintenance_records` | `id` | `equipment_id`, `incident_id`, `technician_id` |
| `audit_logs` | `id` | `user_id` |

## Affectation polymorphe

```text
assignments
  equipment_id       NOT NULL
  beneficiary_type   NOT NULL  CHECK IN ('EMPLOYEE','DEPARTMENT','LOCATION')
  employee_id        NULLABLE
  department_id      NULLABLE
  location_id        NULLABLE
  assigned_at        NOT NULL
  returned_at        NULLABLE
  assigned_by        NOT NULL
  status             NOT NULL

CHECK (
  (beneficiary_type = 'EMPLOYEE'   AND employee_id IS NOT NULL
                                   AND department_id IS NULL
                                   AND location_id IS NULL)
  OR
  (beneficiary_type = 'DEPARTMENT' AND department_id IS NOT NULL
                                   AND employee_id IS NULL
                                   AND location_id IS NULL)
  OR
  (beneficiary_type = 'LOCATION'   AND location_id IS NOT NULL
                                   AND employee_id IS NULL
                                   AND department_id IS NULL)
)
```

## Contraintes de coherence

- `equipments.code` est unique.
- `users.email` est unique.
- `employees.matricule` est unique.
- `incidents.reference` est unique.
- Une seule ligne active est possible par equipement :

```sql
CREATE UNIQUE INDEX uq_assignments_one_active_per_equipment
ON assignments (equipment_id)
WHERE status = 'ACTIVE' AND returned_at IS NULL;
```

- Les suppressions de donnees historiques seront privilegiees sous forme d'archivage.
- Les relations historiques doivent conserver les identifiants des auteurs.
