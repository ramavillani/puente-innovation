ALTER TABLE services
    ADD COLUMN quote_id BIGINT UNIQUE REFERENCES quotes(id) ON DELETE SET NULL;

CREATE INDEX idx_services_quote_id ON services(quote_id) WHERE quote_id IS NOT NULL;
