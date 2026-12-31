package com.turismoelpuente.api;

import com.turismoelpuente.service.ServiceStatus;
import com.turismoelpuente.service.TripType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

public final class ServiceDtos {
    private ServiceDtos() {}
    public record ServiceRequest(@NotNull Long clientId, @NotBlank @Size(max = 80) String serviceType,
                                 @NotNull TripType tripType, @NotNull LocalDateTime startsAt,
                                 @NotNull LocalDateTime endsAt, @NotBlank @Size(max = 240) String origin,
                                 @NotBlank @Size(max = 240) String destination,
                                 @Size(max = 1500) String intermediateStops, @Min(1) int passengerCount,
                                 @Min(0) int luggageCount, @Size(max = 60) String requestedUnitType,
                                 Long assignedVehicleId, Long assignedDriverId, Long quoteId,
                                 @DecimalMin("0.00") BigDecimal quotedAmount,
                                 @NotBlank @Pattern(regexp = "[A-Za-z]{3}") String currency,
                                 @NotNull ServiceStatus status, @Size(max = 1500) String observations,
                                 LocalDateTime actualStartsAt, LocalDateTime actualEndsAt) {
        public ServiceRequest(Long clientId, String serviceType, TripType tripType, LocalDateTime startsAt,
                              LocalDateTime endsAt, String origin, String destination, String intermediateStops,
                              int passengerCount, int luggageCount, String requestedUnitType, Long assignedVehicleId,
                              Long assignedDriverId, Long quoteId, BigDecimal quotedAmount, String currency,
                              ServiceStatus status, String observations) {
            this(clientId, serviceType, tripType, startsAt, endsAt, origin, destination, intermediateStops,
                    passengerCount, luggageCount, requestedUnitType, assignedVehicleId, assignedDriverId, quoteId,
                    quotedAmount, currency, status, observations, null, null);
        }
    }
    public record ServiceStatusRequest(@NotNull ServiceStatus status) {}
    public record ServiceResponse(Long id, String number, Long clientId, String clientName, String serviceType,
                                  TripType tripType, LocalDateTime startsAt, LocalDateTime endsAt,
                                  String origin, String destination, String intermediateStops, int passengerCount,
                                  int luggageCount, String requestedUnitType, Long assignedVehicleId,
                                  String assignedVehicleRegistration, Long assignedDriverId, String assignedDriverName,
                                  Long quoteId, String quoteNumber, BigDecimal quotedAmount,
                                  String currency, ServiceStatus status, String observations,
                                  LocalDateTime actualStartsAt, LocalDateTime actualEndsAt,
                                  Instant createdAt, Instant updatedAt, String createdBy, String updatedBy) {}
}
