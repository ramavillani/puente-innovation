package com.turismoelpuente.settlement;

import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.user.UserEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity @Table(name = "driver_monthly_settlements", uniqueConstraints = @UniqueConstraint(columnNames = {"driver_id", "month_start"}))
public class DriverMonthlySettlementEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "driver_id", nullable = false) private DriverEntity driver;
    @Column(name = "month_start", nullable = false) private LocalDate monthStart;
    @Column(name = "hourly_rate", nullable = false, precision = 14, scale = 2) private BigDecimal hourlyRate;
    @Column(name = "monthly_fixed_amount", nullable = false, precision = 14, scale = 2) private BigDecimal monthlyFixedAmount;
    @Column(name = "worked_hours", nullable = false, precision = 10, scale = 2) private BigDecimal workedHours;
    @Column(name = "hourly_subtotal", nullable = false, precision = 14, scale = 2) private BigDecimal hourlySubtotal;
    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2) private BigDecimal totalAmount;
    @Column(nullable = false, length = 3) private String currency;
    @Column(name = "service_count", nullable = false) private int serviceCount;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private SettlementStatus status = SettlementStatus.BORRADOR;
    @Column(name = "approved_at") private Instant approvedAt;
    @Column(name = "paid_at") private Instant paidAt;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by_user_id") private UserEntity createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "updated_by_user_id") private UserEntity updatedBy;
    protected DriverMonthlySettlementEntity() {}
    public DriverMonthlySettlementEntity(DriverEntity driver, LocalDate monthStart, BigDecimal hourlyRate, BigDecimal monthlyFixedAmount,
                                        BigDecimal workedHours, BigDecimal hourlySubtotal, BigDecimal totalAmount,
                                        String currency, int serviceCount, UserEntity actor) {
        this.driver = driver; this.monthStart = monthStart; this.hourlyRate = hourlyRate; this.monthlyFixedAmount = monthlyFixedAmount;
        this.workedHours = workedHours; this.hourlySubtotal = hourlySubtotal; this.totalAmount = totalAmount;
        this.currency = currency; this.serviceCount = serviceCount; this.createdBy = actor; this.updatedBy = actor;
    }
    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public void recalculate(BigDecimal hourlyRate, BigDecimal monthlyFixedAmount, BigDecimal workedHours, BigDecimal hourlySubtotal,
                            BigDecimal totalAmount, String currency, int serviceCount, UserEntity actor) {
        if (status != SettlementStatus.BORRADOR) throw new IllegalStateException("Solo se puede recalcular una liquidación en borrador");
        this.hourlyRate = hourlyRate; this.monthlyFixedAmount = monthlyFixedAmount; this.workedHours = workedHours;
        this.hourlySubtotal = hourlySubtotal; this.totalAmount = totalAmount; this.currency = currency; this.serviceCount = serviceCount; this.updatedBy = actor;
    }
    public void setStatus(SettlementStatus next, UserEntity actor) {
        if (status == SettlementStatus.BORRADOR && next == SettlementStatus.APROBADA) approvedAt = Instant.now();
        else if (status == SettlementStatus.APROBADA && next == SettlementStatus.PAGADA) paidAt = Instant.now();
        else if (status == SettlementStatus.APROBADA && next == SettlementStatus.BORRADOR) approvedAt = null;
        else throw new IllegalArgumentException("La liquidación debe pasar de borrador a aprobada y luego a pagada");
        status = next; updatedBy = actor;
    }
    public Long getId() { return id; }
    public DriverEntity getDriver() { return driver; }
    public LocalDate getMonthStart() { return monthStart; }
    public BigDecimal getHourlyRate() { return hourlyRate; }
    public BigDecimal getMonthlyFixedAmount() { return monthlyFixedAmount; }
    public BigDecimal getWorkedHours() { return workedHours; }
    public BigDecimal getHourlySubtotal() { return hourlySubtotal; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public String getCurrency() { return currency; }
    public int getServiceCount() { return serviceCount; }
    public SettlementStatus getStatus() { return status; }
    public Instant getApprovedAt() { return approvedAt; }
    public Instant getPaidAt() { return paidAt; }
}
