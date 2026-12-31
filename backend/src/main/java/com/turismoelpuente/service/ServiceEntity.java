package com.turismoelpuente.service;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.fleet.VehicleEntity;
import com.turismoelpuente.quote.QuoteEntity;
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
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "services")
public class ServiceEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "client_id", nullable = false)
    private ClientEntity client;
    @Column(name = "service_type", nullable = false, length = 80)
    private String serviceType;
    @Enumerated(EnumType.STRING) @Column(name = "trip_type", nullable = false, length = 24)
    private TripType tripType = TripType.IDA;
    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;
    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;
    @Column(name = "actual_starts_at")
    private LocalDateTime actualStartsAt;
    @Column(name = "actual_ends_at")
    private LocalDateTime actualEndsAt;
    @Column(nullable = false, length = 240)
    private String origin;
    @Column(nullable = false, length = 240)
    private String destination;
    @Column(name = "intermediate_stops", length = 1500)
    private String intermediateStops;
    @Column(name = "passenger_count", nullable = false)
    private int passengerCount;
    @Column(name = "luggage_count", nullable = false)
    private int luggageCount;
    @Column(name = "requested_unit_type", length = 60)
    private String requestedUnitType;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "assigned_vehicle_id")
    private VehicleEntity assignedVehicle;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "assigned_driver_id")
    private DriverEntity assignedDriver;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "quote_id")
    private QuoteEntity quote;
    @Column(name = "quoted_amount", precision = 14, scale = 2)
    private BigDecimal quotedAmount;
    @Column(nullable = false, length = 3)
    private String currency = "ARS";
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32)
    private ServiceStatus status = ServiceStatus.PENDIENTE_ASIGNACION;
    @Column(length = 1500)
    private String observations;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id")
    private UserEntity createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "updated_by_user_id")
    private UserEntity updatedBy;

    protected ServiceEntity() {}
    public ServiceEntity(ClientEntity client, String serviceType, TripType tripType, LocalDateTime startsAt,
                         LocalDateTime endsAt, String origin, String destination, String intermediateStops,
                         int passengerCount, int luggageCount, String requestedUnitType, BigDecimal quotedAmount,
                         String currency, ServiceStatus status, String observations, VehicleEntity assignedVehicle,
                         DriverEntity assignedDriver, QuoteEntity quote, UserEntity actor,
                         LocalDateTime actualStartsAt, LocalDateTime actualEndsAt) {
        this.client = client; this.serviceType = serviceType; this.tripType = tripType; this.startsAt = startsAt;
        this.endsAt = endsAt; this.origin = origin; this.destination = destination; this.intermediateStops = intermediateStops;
        this.passengerCount = passengerCount; this.luggageCount = luggageCount; this.requestedUnitType = requestedUnitType;
        this.quotedAmount = quotedAmount; this.currency = currency; this.status = status; this.observations = observations;
        this.assignedVehicle = assignedVehicle; this.assignedDriver = assignedDriver; this.quote = quote;
        this.actualStartsAt = actualStartsAt; this.actualEndsAt = actualEndsAt;
        if (status == ServiceStatus.EN_CURSO && this.actualStartsAt == null) this.actualStartsAt = LocalDateTime.now();
        if (status == ServiceStatus.FINALIZADO && this.actualStartsAt != null && this.actualEndsAt == null) this.actualEndsAt = LocalDateTime.now();
        this.createdBy = actor; this.updatedBy = actor;
    }
    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public Long getId() { return id; }
    public ClientEntity getClient() { return client; }
    public String getServiceType() { return serviceType; }
    public TripType getTripType() { return tripType; }
    public LocalDateTime getStartsAt() { return startsAt; }
    public LocalDateTime getEndsAt() { return endsAt; }
    public LocalDateTime getActualStartsAt() { return actualStartsAt; }
    public LocalDateTime getActualEndsAt() { return actualEndsAt; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
    public String getIntermediateStops() { return intermediateStops; }
    public int getPassengerCount() { return passengerCount; }
    public int getLuggageCount() { return luggageCount; }
    public String getRequestedUnitType() { return requestedUnitType; }
    public VehicleEntity getAssignedVehicle() { return assignedVehicle; }
    public DriverEntity getAssignedDriver() { return assignedDriver; }
    public QuoteEntity getQuote() { return quote; }
    public void linkQuote(QuoteEntity quote) { this.quote = quote; }
    public BigDecimal getQuotedAmount() { return quotedAmount; }
    public String getCurrency() { return currency; }
    public ServiceStatus getStatus() { return status; }
    public String getObservations() { return observations; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedByName() { return createdBy == null ? null : createdBy.getFullName(); }
    public String getUpdatedByName() { return updatedBy == null ? null : updatedBy.getFullName(); }
    public void update(ClientEntity client, String serviceType, TripType tripType, LocalDateTime startsAt,
                       LocalDateTime endsAt, String origin, String destination, String intermediateStops,
                       int passengerCount, int luggageCount, String requestedUnitType, BigDecimal quotedAmount,
                       String currency, ServiceStatus status, String observations, VehicleEntity assignedVehicle,
                       DriverEntity assignedDriver, QuoteEntity quote, UserEntity actor,
                       LocalDateTime actualStartsAt, LocalDateTime actualEndsAt) {
        this.client = client; this.serviceType = serviceType; this.tripType = tripType; this.startsAt = startsAt;
        this.endsAt = endsAt; this.origin = origin; this.destination = destination; this.intermediateStops = intermediateStops;
        this.passengerCount = passengerCount; this.luggageCount = luggageCount; this.requestedUnitType = requestedUnitType;
        this.quotedAmount = quotedAmount; this.currency = currency; this.observations = observations;
        this.assignedVehicle = assignedVehicle; this.assignedDriver = assignedDriver; this.quote = quote;
        this.actualStartsAt = actualStartsAt; this.actualEndsAt = actualEndsAt;
        setStatus(status, actor);
    }
    public void setStatus(ServiceStatus status, UserEntity actor) {
        LocalDateTime now = LocalDateTime.now();
        if (status == ServiceStatus.EN_CURSO && actualStartsAt == null) actualStartsAt = now;
        if (status == ServiceStatus.FINALIZADO && actualStartsAt != null && actualEndsAt == null) actualEndsAt = now;
        this.status = status; this.updatedBy = actor;
    }
}
