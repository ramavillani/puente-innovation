ALTER TABLE clients
    ADD COLUMN client_type VARCHAR(24) NOT NULL DEFAULT 'SIN_CLASIFICAR';

ALTER TABLE clients
    ADD CONSTRAINT ck_clients_client_type
    CHECK (client_type IN ('PERSONA', 'EMPRESA', 'SIN_CLASIFICAR'));
