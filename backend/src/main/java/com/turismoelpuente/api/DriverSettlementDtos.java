package com.turismoelpuente.api;

import com.turismoelpuente.settlement.SettlementStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public final class DriverSettlementDtos {
    private DriverSettlementDtos() {}
    public record RateRequest(@NotNull LocalDate effectiveFrom, @NotNull @DecimalMin("0.00") BigDecimal hourlyRate,
                              @NotNull @DecimalMin("0.00") BigDecimal monthlyFixedAmount,
                              @NotBlank @Pattern(regexp = "[A-Za-z]{3}") String currency) {}
    public record StatusRequest(@NotNull SettlementStatus status) {}
    public record SettlementResponse(Long id, Long driverId, String driverName, String dni, LocalDate monthStart,
                                     LocalDate rateEffectiveFrom, BigDecimal hourlyRate, BigDecimal monthlyFixedAmount,
                                     BigDecimal workedHours, BigDecimal hourlySubtotal, BigDecimal totalAmount,
                                     String currency, int serviceCount, SettlementStatus status,
                                     Instant approvedAt, Instant paidAt, boolean hasRate) {}
}
