package com.turismoelpuente.fleet;

import com.turismoelpuente.user.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "vehicles")
public class VehicleEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 12)
    private String registration;
    @Column(name = "unit_type", nullable = false, length = 60)
    private String unitType;
    @Column(length = 80)
    private String brand;
    @Column(length = 100)
    private String model;
    @Column(name = "model_year")
    private Integer modelYear;
    @Column(name = "passenger_capacity", nullable = false)
    private int passengerCapacity;
    @Column(name = "luggage_capacity", nullable = false)
    private int luggageCapacity;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 24)
    private VehicleStatus status = VehicleStatus.DISPONIBLE;
    @Column(length = 1500)
    private String observations;
    @Column(length = 500)
    private String documentation;
    @Column(name = "documentation_expires_at")
    private LocalDate documentationExpiresAt;
    @Column(name = "maintenance_info", length = 1500)
    private String maintenanceInfo;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id")
    private UserEntity createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "updated_by_user_id")
    private UserEntity updatedBy;

    protected VehicleEntity() {}
    public VehicleEntity(String registration, String unitType, String brand, String model, Integer modelYear,
                         int passengerCapacity, int luggageCapacity, VehicleStatus status, String observations,
                         String documentation, LocalDate documentationExpiresAt, String maintenanceInfo, UserEntity actor) {
        this.registration = registration; this.unitType = unitType; this.brand = brand; this.model = model;
        this.modelYear = modelYear; this.passengerCapacity = passengerCapacity; this.luggageCapacity = luggageCapacity;
        this.status = status; this.observations = observations; this.documentation = documentation;
        this.documentationExpiresAt = documentationExpiresAt; this.maintenanceInfo = maintenanceInfo;
        this.createdBy = actor; this.updatedBy = actor;
    }
    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public Long getId() { return id; }
    public String getRegistration() { return registration; }
    public String getUnitType() { return unitType; }
    public String getBrand() { return brand; }
    public String getModel() { return model; }
    public Integer getModelYear() { return modelYear; }
    public int getPassengerCapacity() { return passengerCapacity; }
    public int getLuggageCapacity() { return luggageCapacity; }
    public VehicleStatus getStatus() { return status; }
    public String getObservations() { return observations; }
    public String getDocumentation() { return documentation; }
    public LocalDate getDocumentationExpiresAt() { return documentationExpiresAt; }
    public String getMaintenanceInfo() { return maintenanceInfo; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedByName() { return createdBy == null ? null : createdBy.getFullName(); }
    public String getUpdatedByName() { return updatedBy == null ? null : updatedBy.getFullName(); }
    public void update(String registration, String unitType, String brand, String model, Integer modelYear,
                       int passengerCapacity, int luggageCapacity, VehicleStatus status, String observations,
                       String documentation, LocalDate documentationExpiresAt, String maintenanceInfo, UserEntity actor) {
        this.registration = registration; this.unitType = unitType; this.brand = brand; this.model = model;
        this.modelYear = modelYear; this.passengerCapacity = passengerCapacity; this.luggageCapacity = luggageCapacity;
        this.status = status; this.observations = observations; this.documentation = documentation;
        this.documentationExpiresAt = documentationExpiresAt; this.maintenanceInfo = maintenanceInfo; this.updatedBy = actor;
    }
    public void setStatus(VehicleStatus status, UserEntity actor) { this.status = status; this.updatedBy = actor; }
}
