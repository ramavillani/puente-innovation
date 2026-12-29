package com.turismoelpuente.client;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "clients")
public class ClientEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 160)
    private String name;
    @Enumerated(EnumType.STRING)
    @Column(name = "client_type", nullable = false, length = 24)
    private ClientType type = ClientType.SIN_CLASIFICAR;
    @Column(name = "contact_name", length = 160)
    private String contactName;
    @Column(length = 254)
    private String email;
    @Column(length = 40)
    private String phone;
    @Column(name = "tax_id", length = 20)
    private String taxId;
    @Column(length = 1500)
    private String notes;
    @Column(nullable = false)
    private boolean active = true;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ClientEntity() {}

    public ClientEntity(ClientType type, String name, String contactName, String email, String phone, String taxId, String notes) {
        this.type = type;
        this.name = name;
        this.contactName = contactName;
        this.email = email;
        this.phone = phone;
        this.taxId = taxId;
        this.notes = notes;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public String getName() { return name; }
    public ClientType getType() { return type; }
    public String getContactName() { return contactName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getTaxId() { return taxId; }
    public String getNotes() { return notes; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(ClientType type, String name, String contactName, String email, String phone, String taxId, String notes) {
        this.type = type;
        this.name = name;
        this.contactName = contactName;
        this.email = email;
        this.phone = phone;
        this.taxId = taxId;
        this.notes = notes;
        this.updatedAt = Instant.now();
    }

    public void setActive(boolean active) {
        this.active = active;
        this.updatedAt = Instant.now();
    }
}
