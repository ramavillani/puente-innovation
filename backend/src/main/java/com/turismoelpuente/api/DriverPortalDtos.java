package com.turismoelpuente.api;

import com.turismoelpuente.service.ServiceStatus;
import java.time.Instant;
import java.time.LocalDateTime;

public final class DriverPortalDtos {
    private DriverPortalDtos() {}
    public record DriverServiceResponse(Long id, String number, String clientName, String clientContactName,
                                        String clientPhone, String clientEmail, String serviceType,
                                        LocalDateTime startsAt, LocalDateTime endsAt, String origin,
                                        String destination, String intermediateStops, int passengerCount,
                                        String vehicleRegistration, ServiceStatus status, String observations,
                                        LocalDateTime actualStartsAt, LocalDateTime actualEndsAt, Instant updatedAt) {}
}
