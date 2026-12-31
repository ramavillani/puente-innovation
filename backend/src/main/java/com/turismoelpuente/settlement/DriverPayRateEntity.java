package com.turismoelpuente.settlement;

import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.user.UserEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity @Table(name = "driver_pay_rates", uniqueConstraints = @UniqueConstraint(columnNames = {"driver_id", "effective_from"}))
public class DriverPayRateEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "driver_id", nullable = false) private DriverEntity driver;
    @Column(name = "effective_from", nullable = false) private LocalDate effectiveFrom;
    @Column(name = "hourly_rate", nullable = false, precision = 14, scale = 2) private BigDecimal hourlyRate;
    @Column(name = "monthly_fixed_amount", nullable = false, precision = 14, scale = 2) private BigDecimal monthlyFixedAmount;
    @Column(nullable = false, length = 3) private String currency;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id") private UserEntity createdBy;
    protected DriverPayRateEntity() {}
    public DriverPayRateEntity(DriverEntity driver, LocalDate effectiveFrom, BigDecimal hourlyRate, BigDecimal monthlyFixedAmount, String currency, UserEntity actor) {
        this.driver = driver; this.effectiveFrom = effectiveFrom; this.hourlyRate = hourlyRate; this.monthlyFixedAmount = monthlyFixedAmount; this.currency = currency; this.createdBy = actor;
    }
    @PrePersist void onCreate() { createdAt = Instant.now(); }
    public void update(BigDecimal hourlyRate, BigDecimal monthlyFixedAmount, String currency) { this.hourlyRate = hourlyRate; this.monthlyFixedAmount = monthlyFixedAmount; this.currency = currency; }
    public Long getId() { return id; }
    public DriverEntity getDriver() { return driver; }
    public LocalDate getEffectiveFrom() { return effectiveFrom; }
    public BigDecimal getHourlyRate() { return hourlyRate; }
    public BigDecimal getMonthlyFixedAmount() { return monthlyFixedAmount; }
    public String getCurrency() { return currency; }
}
