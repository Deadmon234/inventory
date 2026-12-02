# Modele conceptuel de donnees

```mermaid
erDiagram
    ROLE ||--o{ USER : attribue
    USER ||--o{ AUDIT_LOG : effectue

    DEPARTMENT ||--o{ EMPLOYEE : emploie
    DEPARTMENT ||--o{ EQUIPMENT : accueille
    EMPLOYEE ||--o{ ASSIGNMENT : beneficie
    USER ||--o{ ASSIGNMENT : realise

    CATEGORY ||--o{ EQUIPMENT : classe
    LOCATION ||--o{ LOCATION : contient
    LOCATION ||--o{ EQUIPMENT : localise
    LOCATION ||--o{ ASSIGNMENT : beneficie

    EQUIPMENT ||--o{ ASSIGNMENT : fait_lobjet
    EQUIPMENT ||--o{ INCIDENT : subit
    EQUIPMENT ||--o{ MAINTENANCE_RECORD : fait_lobjet

    USER ||--o{ INCIDENT : declare
    USER ||--o{ MAINTENANCE_RECORD : intervient
    INCIDENT ||--o{ MAINTENANCE_RECORD : provoque

    ROLE {
        uuid id PK
        string name
        string description
    }

    USER {
        uuid id PK
        string email
        string password_hash
        uuid role_id FK
        boolean active
    }

    EMPLOYEE {
        uuid id PK
        string matricule
        string firstname
        string lastname
        string email
        uuid department_id FK
        string position
        string status
    }

    DEPARTMENT {
        uuid id PK
        string code
        string name
        uuid responsible_id FK
        boolean active
    }

    CATEGORY {
        uuid id PK
        string code
        string name
        boolean active
    }

    LOCATION {
        uuid id PK
        string code
        string name
        uuid parent_id FK
        boolean active
    }

    EQUIPMENT {
        uuid id PK
        string code
        string name
        uuid category_id FK
        uuid department_id FK
        uuid location_id FK
        equipment_status operating_status
        equipment_status administrative_status
    }

    ASSIGNMENT {
        uuid id PK
        uuid equipment_id FK
        beneficiary_type beneficiary_type
        uuid employee_id FK
        uuid department_id FK
        uuid location_id FK
        datetime assigned_at
        datetime returned_at
        uuid assigned_by FK
        assignment_status status
    }

    INCIDENT {
        uuid id PK
        string reference
        uuid equipment_id FK
        uuid reported_by FK
        datetime reported_at
        incident_priority priority
        incident_status status
    }

    MAINTENANCE_RECORD {
        uuid id PK
        uuid equipment_id FK
        uuid incident_id FK
        uuid technician_id FK
        datetime started_at
        datetime ended_at
        decimal repair_cost
        string result
    }

    AUDIT_LOG {
        uuid id PK
        uuid user_id FK
        string action
        string entity
        uuid entity_id
        datetime created_at
    }
```

## Contraintes conceptuelles

- Le code de chaque equipement est unique.
- Un equipement ne peut avoir qu'une seule affectation active.
- Une affectation contient exactement une cible, determinee par `beneficiaryType`.
- Une affectation termine obligatoirement l'affectation active precedente.
- Un equipement archive ne peut pas recevoir une nouvelle affectation.
- Un equipement DEFECTIVE ou MAINTENANCE n'est pas disponible.
- Tout incident cible exactement un equipement.
- Une intervention cible un equipement et, lorsqu'elle concerne une panne, un incident.
- Chaque operation importante genere une entree d'audit avec son auteur.
