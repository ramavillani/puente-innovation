CREATE TABLE driver_pay_rates (
    id BIGSERIAL PRIMARY KEY,
    driver_id BIGINT NOT NULL REFERENCES drivers(id),
    effective_from DATE NOT NULL,
    hourly_rate NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (hourly_rate >= 0),
    monthly_fixed_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (monthly_fixed_amount >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'ARS',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by_user_id BIGINT REFERENCES users(id),
    CONSTRAINT uq_driver_pay_rate_month UNIQUE (driver_id, effective_from),
    CONSTRAINT ck_driver_pay_rate_month_start CHECK (EXTRACT(DAY FROM effective_from) = 1)
);

CREATE TABLE driver_monthly_settlements (
    id BIGSERIAL PRIMARY KEY,
    driver_id BIGINT NOT NULL REFERENCES drivers(id),
    month_start DATE NOT NULL,
    hourly_rate NUMERIC(14,2) NOT NULL,
    monthly_fixed_amount NUMERIC(14,2) NOT NULL,
    worked_hours NUMERIC(10,2) NOT NULL,
    hourly_subtotal NUMERIC(14,2) NOT NULL,
    total_amount NUMERIC(14,2) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    service_count INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'BORRADOR',
    approved_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by_user_id BIGINT REFERENCES users(id),
    updated_by_user_id BIGINT REFERENCES users(id),
    CONSTRAINT uq_driver_settlement_month UNIQUE (driver_id, month_start),
    CONSTRAINT ck_driver_settlement_month_start CHECK (EXTRACT(DAY FROM month_start) = 1),
    CONSTRAINT ck_driver_settlement_status CHECK (status IN ('BORRADOR', 'APROBADA', 'PAGADA'))
);

ALTER TABLE services ADD COLUMN actual_starts_at TIMESTAMP;
ALTER TABLE services ADD COLUMN actual_ends_at TIMESTAMP;
ALTER TABLE services ADD CONSTRAINT ck_service_actual_times
    CHECK (actual_ends_at IS NULL OR actual_starts_at IS NOT NULL AND actual_ends_at > actual_starts_at);

CREATE INDEX ix_services_driver_actual_time ON services(assigned_driver_id, actual_starts_at, actual_ends_at)
    WHERE assigned_driver_id IS NOT NULL;
