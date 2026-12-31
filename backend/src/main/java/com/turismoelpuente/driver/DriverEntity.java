package com.turismoelpuente.driver;

import com.turismoelpuente.user.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
@Table(name = "drivers")
public class DriverEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;
    @Column(nullable = false, length = 20)
    private String dni;
    @Column(length = 40)
    private String phone;
    @Column(length = 254)
    private String email;
    @Column(name = "license_number", length = 40)
    private String licenseNumber;
    @Column(name = "license_category", length = 60)
    private String licenseCategory;
    @Column(name = "license_expires_at")
    private LocalDate licenseExpiresAt;
    @Column(nullable = false)
    private boolean active = true;
    @Column(length = 1500)
    private String observations;
    @Column(name = "photo_data", columnDefinition = "TEXT")
    private String photoData;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id")
    private UserEntity createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "updated_by_user_id")
    private UserEntity updatedBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "portal_user_id", unique = true)
    private UserEntity portalUser;

    protected DriverEntity() {}
    public DriverEntity(String fullName, String dni, String phone, String email, String licenseNumber,
                        String licenseCategory, LocalDate licenseExpiresAt, String observations, String photoData, UserEntity actor) {
        this.fullName = fullName; this.dni = dni; this.phone = phone; this.email = email;
        this.licenseNumber = licenseNumber; this.licenseCategory = licenseCategory;
        this.licenseExpiresAt = licenseExpiresAt; this.observations = observations; this.photoData = photoData;
        this.createdBy = actor; this.updatedBy = actor;
    }
    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getDni() { return dni; }
    public String getPhone() { return phone; }
    public String getEmail() { return email; }
    public String getLicenseNumber() { return licenseNumber; }
    public String getLicenseCategory() { return licenseCategory; }
    public LocalDate getLicenseExpiresAt() { return licenseExpiresAt; }
    public boolean isActive() { return active; }
    public String getObservations() { return observations; }
    public String getPhotoData() { return photoData; }
    public UserEntity getPortalUser() { return portalUser; }
    public void setPortalUser(UserEntity portalUser) { this.portalUser = portalUser; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedByName() { return createdBy == null ? null : createdBy.getFullName(); }
    public String getUpdatedByName() { return updatedBy == null ? null : updatedBy.getFullName(); }
    public void update(String fullName, String dni, String phone, String email, String licenseNumber,
                       String licenseCategory, LocalDate licenseExpiresAt, boolean active, String observations,
                       String photoData, UserEntity actor) {
        this.fullName = fullName; this.dni = dni; this.phone = phone; this.email = email;
        this.licenseNumber = licenseNumber; this.licenseCategory = licenseCategory;
        this.licenseExpiresAt = licenseExpiresAt; this.active = active; this.observations = observations;
        this.photoData = photoData; this.updatedBy = actor;
    }
    public void setActive(boolean active, UserEntity actor) { this.active = active; this.updatedBy = actor; }
}
