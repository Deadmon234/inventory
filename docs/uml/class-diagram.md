# Diagramme de classes

```mermaid
classDiagram
    class Role {
        +UUID id
        +String name
        +String description
    }

    class User {
        +UUID id
        +String email
        +String passwordHash
        +Boolean active
        +DateTime createdAt
    }

    class Employee {
        +UUID id
        +String matricule
        +String firstname
        +String lastname
        +String email
        +String phone
        +String position
        +String status
    }

    class Department {
        +UUID id
        +String code
        +String name
        +String description
        +Boolean active
    }

    class Category {
        +UUID id
        +String code
        +String name
        +String description
        +Boolean active
    }

    class Location {
        +UUID id
        +String code
        +String name
        +String description
        +Boolean active
    }

    class Equipment {
        +UUID id
        +String code
        +String name
        +String brand
        +String model
        +String serialNumber
        +String description
        +Date acquisitionDate
        +String supplier
        +Decimal acquisitionPrice
        +Integer warrantyMonths
        +EquipmentOperatingStatus operatingStatus
        +EquipmentAdminStatus administrativeStatus
        +Date lastVerifiedAt
        +String comment
    }

    class Assignment {
        +UUID id
        +AssignmentBeneficiaryType beneficiaryType
        +DateTime assignedAt
        +DateTime returnedAt
        +AssignmentStatus status
        +String comment
    }

    class Incident {
        +UUID id
        +String reference
        +String problemType
        +String description
        +IncidentPriority priority
        +IncidentStatus status
        +DateTime reportedAt
    }

    class MaintenanceRecord {
        +UUID id
        +DateTime startedAt
        +DateTime endedAt
        +String interventionType
        +String diagnosis
        +String actions
        +String replacedParts
        +Decimal repairCost
        +String result
        +String comment
    }

    class AuditLog {
        +UUID id
        +String action
        +String entity
        +UUID entityId
        +JSON changes
        +DateTime createdAt
    }

    Role "1" -- "*" User
    Department "1" -- "*" Employee
    Department "1" -- "*" Equipment
    Department "1" -- "*" Assignment
    Category "1" -- "*" Equipment
    Location "1" -- "*" Location : parent
    Location "1" -- "*" Equipment
    Location "1" -- "*" Assignment
    Employee "1" -- "*" Assignment
    Employee "1" -- "*" Incident : reports
    User "1" -- "*" Assignment : assignedBy
    User "1" -- "*" AuditLog : performedBy
    Equipment "1" -- "*" Assignment
    Equipment "1" -- "*" Incident
    Equipment "1" -- "*" MaintenanceRecord
    Incident "1" -- "*" MaintenanceRecord
    User "1" -- "*" MaintenanceRecord : technician
```

## Enumerations principales

| Enumeration | Valeurs |
|---|---|
| `EquipmentOperatingStatus` | FUNCTIONAL, DEFECTIVE, MAINTENANCE, OUT_OF_SERVICE |
| `EquipmentAdminStatus` | ACTIVE, RESERVED, ARCHIVED |
| `AssignmentBeneficiaryType` | EMPLOYEE, DEPARTMENT, LOCATION |
| `AssignmentStatus` | ACTIVE, RETURNED, CANCELLED |
| `IncidentPriority` | LOW, MEDIUM, HIGH, CRITICAL |
| `IncidentStatus` | NEW, DIAGNOSIS, WAITING, IN_REPAIR, RESOLVED, CLOSED |
| `MaintenanceResult` | RESTORED, NOT_RESTORABLE, REPLACEMENT_REQUIRED |
