package com.turismoelpuente.quote;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "quote_trips")
public class QuoteTripEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "quote_id", nullable = false)
    private QuoteEntity quote;
    @Column(name = "trip_order", nullable = false)
    private int order;
    @Column(name = "starts_at", nullable = false)
    private LocalDateTime startsAt;
    @Column(name = "ends_at", nullable = false)
    private LocalDateTime endsAt;
    @Column(nullable = false, length = 240)
    private String origin;
    @Column(nullable = false, length = 240)
    private String destination;

    protected QuoteTripEntity() {}
    public QuoteTripEntity(QuoteEntity quote, int order, LocalDateTime startsAt, LocalDateTime endsAt, String origin, String destination) {
        this.quote = quote; this.order = order; this.startsAt = startsAt; this.endsAt = endsAt; this.origin = origin; this.destination = destination;
    }
    public int getOrder() { return order; }
    public LocalDateTime getStartsAt() { return startsAt; }
    public LocalDateTime getEndsAt() { return endsAt; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
}
