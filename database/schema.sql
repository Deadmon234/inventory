CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id UUID NOT NULL REFERENCES roles(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    responsible_id UUID,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    matricule VARCHAR(50) NOT NULL UNIQUE,
    firstname VARCHAR(100) NOT NULL,
    lastname VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    department_id UUID REFERENCES departments(id),
    type VARCHAR(50) NOT NULL DEFAULT 'EMPLOYEE',
    position VARCHAR(150),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE departments
    ADD CONSTRAINT fk_department_responsible
    FOREIGN KEY (responsible_id) REFERENCES employees(id);

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES locations(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE equipment_inventory_code_seq AS BIGINT START WITH 1;

CREATE TABLE equipments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    category_id UUID NOT NULL REFERENCES categories(id),
    brand VARCHAR(150),
    model VARCHAR(150),
    serial_number VARCHAR(150),
    description TEXT,
    acquisition_date DATE,
    owner VARCHAR(255),
    acquisition_price NUMERIC(15, 2),
    warranty_months INTEGER,
    operating_status VARCHAR(30) NOT NULL DEFAULT 'FUNCTIONAL',
    administrative_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    department_id UUID REFERENCES departments(id),
    location_id UUID REFERENCES locations(id),
    last_verified_at TIMESTAMPTZ,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE equipment_characteristics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipments(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    value VARCHAR(1000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_equipment_characteristics_equipment_name
        UNIQUE (equipment_id, name)
);

CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipments(id),
    beneficiary_type VARCHAR(20) NOT NULL,
    employee_id UUID REFERENCES employees(id),
    department_id UUID REFERENCES departments(id),
    location_id UUID REFERENCES locations(id),
    assigned_at TIMESTAMPTZ NOT NULL,
    returned_at TIMESTAMPTZ,
    assigned_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_assignment_beneficiary CHECK (
        (beneficiary_type = 'EMPLOYEE' AND employee_id IS NOT NULL
            AND department_id IS NULL AND location_id IS NULL)
        OR
        (beneficiary_type = 'DEPARTMENT' AND department_id IS NOT NULL
            AND employee_id IS NULL AND location_id IS NULL)
        OR
        (beneficiary_type = 'LOCATION' AND location_id IS NOT NULL
            AND employee_id IS NULL AND department_id IS NULL)
    )
);

CREATE UNIQUE INDEX uq_assignments_one_active_per_equipment
    ON assignments (equipment_id)
    WHERE status = 'ACTIVE' AND returned_at IS NULL;

CREATE TABLE incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference VARCHAR(50) NOT NULL UNIQUE,
    equipment_id UUID NOT NULL REFERENCES equipments(id),
    reported_by UUID NOT NULL REFERENCES users(id),
    technician_id UUID REFERENCES users(id),
    reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    problem_type VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE maintenance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference VARCHAR(50) NOT NULL UNIQUE,
    equipment_id UUID NOT NULL REFERENCES equipments(id),
    incident_id UUID REFERENCES incidents(id),
    technician_id UUID NOT NULL REFERENCES users(id),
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
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(100) NOT NULL,
    entity_id UUID,
    changes JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    deduplication_key VARCHAR(255) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    entity_type VARCHAR(30) NOT NULL,
    entity_id UUID NOT NULL,
    read_at TIMESTAMPTZ,
    archived_at TIMESTAMPTZ,
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_equipments_category ON equipments(category_id);
CREATE INDEX idx_equipments_location ON equipments(location_id);
CREATE INDEX idx_equipments_operating_status ON equipments(operating_status);
CREATE INDEX idx_assignments_equipment ON assignments(equipment_id);
CREATE INDEX idx_assignments_status ON assignments(status);
CREATE INDEX idx_incidents_equipment ON incidents(equipment_id);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_maintenance_equipment ON maintenance_records(equipment_id);
CREATE INDEX idx_maintenance_incident ON maintenance_records(incident_id);
CREATE INDEX idx_maintenance_status_planned_at ON maintenance_records(status, planned_at);
CREATE INDEX idx_maintenance_technician_status ON maintenance_records(technician_id, status);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity, entity_id);
CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, read_at, created_at);
CREATE INDEX idx_notifications_user_deleted_archived_created
    ON notifications(user_id, deleted_at, archived_at, created_at);
CREATE INDEX idx_notifications_user_deleted_favorite_created
    ON notifications(user_id, deleted_at, is_favorite, created_at);
