package com.turismoelpuente.quote;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.service.TripType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.CascadeType;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "quotes")
public class QuoteEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "client_id", nullable = false)
    private ClientEntity client;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 24)
    private QuoteSource source;
    @Column(name = "service_type", nullable = false, length = 80)
    private String serviceType;
    @Enumerated(EnumType.STRING) @Column(name = "trip_type", nullable = false, length = 24)
    private TripType tripType = TripType.IDA;
    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;
    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;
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
    @Column(name = "quoted_amount", precision = 14, scale = 2)
    private BigDecimal quotedAmount;
    @Column(nullable = false, length = 3)
    private String currency = "ARS";
    @Column(name = "commercial_terms", length = 2000)
    private String commercialTerms;
    @Column(name = "valid_until")
    private LocalDate validUntil;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 24)
    private QuoteStatus status = QuoteStatus.NUEVA;
    @Column(name = "internal_observations", length = 1500)
    private String internalObservations;
    @Column(name = "converted_service_id", unique = true)
    private Long convertedServiceId;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id")
    private UserEntity createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "updated_by_user_id")
    private UserEntity updatedBy;
    @OneToMany(mappedBy = "quote", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuoteTripEntity> trips = new ArrayList<>();

    protected QuoteEntity() {}

    public QuoteEntity(ClientEntity client, QuoteSource source, String serviceType, TripType tripType,
                       LocalDateTime startsAt, LocalDateTime endsAt, String origin, String destination,
                       String intermediateStops, int passengerCount, int luggageCount, String requestedUnitType,
                       BigDecimal quotedAmount, String currency, String commercialTerms, LocalDate validUntil,
                       QuoteStatus status, String internalObservations, UserEntity actor) {
        this.client = client; this.source = source; this.serviceType = serviceType; this.tripType = tripType;
        this.startsAt = startsAt; this.endsAt = endsAt; this.origin = origin; this.destination = destination;
        this.intermediateStops = intermediateStops; this.passengerCount = passengerCount; this.luggageCount = luggageCount;
        this.requestedUnitType = requestedUnitType; this.quotedAmount = quotedAmount; this.currency = currency;
        this.commercialTerms = commercialTerms; this.validUntil = validUntil; this.status = status;
        this.internalObservations = internalObservations; this.createdBy = actor; this.updatedBy = actor;
    }

    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public ClientEntity getClient() { return client; }
    public QuoteSource getSource() { return source; }
    public String getServiceType() { return serviceType; }
    public TripType getTripType() { return tripType; }
    public LocalDateTime getStartsAt() { return startsAt; }
    public LocalDateTime getEndsAt() { return endsAt; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
    public String getIntermediateStops() { return intermediateStops; }
    public int getPassengerCount() { return passengerCount; }
    public int getLuggageCount() { return luggageCount; }
    public String getRequestedUnitType() { return requestedUnitType; }
    public BigDecimal getQuotedAmount() { return quotedAmount; }
    public String getCurrency() { return currency; }
    public String getCommercialTerms() { return commercialTerms; }
    public LocalDate getValidUntil() { return validUntil; }
    public QuoteStatus getStatus() { return status; }
    public String getInternalObservations() { return internalObservations; }
    public Long getConvertedServiceId() { return convertedServiceId; }
    public List<QuoteTripEntity> getTrips() { return trips.stream().sorted(Comparator.comparingInt(QuoteTripEntity::getOrder)).toList(); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedByName() { return createdBy == null ? null : createdBy.getFullName(); }
    public String getUpdatedByName() { return updatedBy == null ? null : updatedBy.getFullName(); }

    public void update(ClientEntity client, QuoteSource source, String serviceType, TripType tripType,
                       LocalDateTime startsAt, LocalDateTime endsAt, String origin, String destination,
                       String intermediateStops, int passengerCount, int luggageCount, String requestedUnitType,
                       BigDecimal quotedAmount, String currency, String commercialTerms, LocalDate validUntil,
                       QuoteStatus status, String internalObservations, UserEntity actor) {
        this.client = client; this.source = source; this.serviceType = serviceType; this.tripType = tripType;
        this.startsAt = startsAt; this.endsAt = endsAt; this.origin = origin; this.destination = destination;
        this.intermediateStops = intermediateStops; this.passengerCount = passengerCount; this.luggageCount = luggageCount;
        this.requestedUnitType = requestedUnitType; this.quotedAmount = quotedAmount; this.currency = currency;
        this.commercialTerms = commercialTerms; this.validUntil = validUntil; this.status = status;
        this.internalObservations = internalObservations; this.updatedBy = actor;
    }

    public void markExpired() { this.status = QuoteStatus.VENCIDA; this.updatedAt = Instant.now(); }
    public void markSent() { this.status = QuoteStatus.ENVIADA; this.updatedAt = Instant.now(); }
    public void convertToService(Long serviceId, UserEntity actor) { this.convertedServiceId = serviceId; this.updatedBy = actor; }
    public void replaceTrips(List<QuoteTripData> rows) {
        trips.clear();
        for (int index = 0; index < rows.size(); index++) {
            QuoteTripData trip = rows.get(index);
            trips.add(new QuoteTripEntity(this, index + 1, trip.startsAt(), trip.endsAt(), trip.origin().strip(), trip.destination().strip()));
        }
        var first = rows.getFirst();
        startsAt = first.startsAt(); endsAt = first.endsAt(); origin = first.origin().strip(); destination = first.destination().strip();
    }
}
