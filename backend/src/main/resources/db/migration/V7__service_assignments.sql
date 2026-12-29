ALTER TABLE services
    ADD COLUMN assigned_vehicle_id BIGINT REFERENCES vehicles(id) ON DELETE RESTRICT,
    ADD COLUMN assigned_driver_id BIGINT REFERENCES drivers(id) ON DELETE RESTRICT;

CREATE INDEX idx_services_vehicle_time ON services(assigned_vehicle_id, starts_at, ends_at) WHERE assigned_vehicle_id IS NOT NULL;
CREATE INDEX idx_services_driver_time ON services(assigned_driver_id, starts_at, ends_at) WHERE assigned_driver_id IS NOT NULL;
