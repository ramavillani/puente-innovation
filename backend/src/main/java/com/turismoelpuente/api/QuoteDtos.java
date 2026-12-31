package com.turismoelpuente.api;

import com.turismoelpuente.quote.QuoteSource;
import com.turismoelpuente.quote.QuoteStatus;
import com.turismoelpuente.service.TripType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class QuoteDtos {
    private QuoteDtos() {}

    public record QuoteRequest(@NotNull Long clientId, @NotNull QuoteSource source,
                               @NotBlank @Size(max = 80) String serviceType, @NotNull TripType tripType,
                               @NotNull LocalDateTime startsAt, @NotNull LocalDateTime endsAt,
                               @NotBlank @Size(max = 240) String origin, @NotBlank @Size(max = 240) String destination,
                               @Size(max = 1500) String intermediateStops, @Min(1) int passengerCount,
                               @Min(0) int luggageCount, @Size(max = 60) String requestedUnitType,
                               @DecimalMin("0.00") BigDecimal quotedAmount,
                               @NotBlank @Pattern(regexp = "[A-Za-z]{3}") String currency,
                               @Size(max = 2000) String commercialTerms, LocalDate validUntil,
                               @NotNull QuoteStatus status, @Size(max = 1500) String internalObservations,
                               @NotEmpty @Size(max = 50) List<@Valid QuoteTripRequest> trips) {}

    public record QuoteTripRequest(@NotNull LocalDateTime startsAt, @NotNull LocalDateTime endsAt,
                                   @NotBlank @Size(max = 240) String origin, @NotBlank @Size(max = 240) String destination) {}
    public record QuoteTripResponse(int order, LocalDateTime startsAt, LocalDateTime endsAt, String origin, String destination) {}

    public record QuoteResponse(Long id, String number, Long clientId, String clientName, QuoteSource source,
                                String serviceType, TripType tripType, LocalDateTime startsAt, LocalDateTime endsAt,
                                String origin, String destination, String intermediateStops, int passengerCount,
                                int luggageCount, String requestedUnitType, BigDecimal quotedAmount, String currency,
                                String commercialTerms, LocalDate validUntil, QuoteStatus status,
                                String internalObservations, Long convertedServiceId, String convertedServiceNumber,
                                Instant createdAt, Instant updatedAt, String createdBy, String updatedBy, List<QuoteTripResponse> trips) {}

    public record QuoteEmailRequest(@NotBlank @Size(max = 2800000) String pdfBase64) {}
    public record QuoteEmailResponse(String message, String recipient) {}
}
