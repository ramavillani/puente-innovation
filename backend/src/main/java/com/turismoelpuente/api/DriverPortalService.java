package com.turismoelpuente.api;

import com.turismoelpuente.driver.DriverRepository;
import com.turismoelpuente.service.ServiceEntity;
import com.turismoelpuente.service.ServiceRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.DriverPortalDtos.*;

@Service
@Transactional(readOnly = true)
public class DriverPortalService {
    private final DriverRepository drivers;
    private final ServiceRepository services;

    public DriverPortalService(DriverRepository drivers, ServiceRepository services) {
        this.drivers = drivers;
        this.services = services;
    }

    public List<DriverServiceResponse> servicesFor(String email, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || to.isAfter(from.plusDays(180))) {
            throw new IllegalArgumentException("El período de consulta debe estar entre 1 y 180 días");
        }
        var driver = drivers.findByPortalUser_EmailIgnoreCase(email).or(() -> drivers.findByEmailIgnoreCase(email))
                .orElseThrow(() -> new EntityNotFoundException("Tu usuario todavía no está vinculado a una ficha de conductor"));
        return services.driverPortalServices(driver.getId(), from.atStartOfDay(), to.plusDays(1).atStartOfDay())
                .stream().map(DriverPortalService::response).toList();
    }

    private static DriverServiceResponse response(ServiceEntity service) {
        var client = service.getClient();
        return new DriverServiceResponse(service.getId(), "S-" + String.format("%05d", service.getId()),
                client.getName(), client.getContactName(), client.getPhone(), client.getEmail(), service.getServiceType(),
                service.getStartsAt(), service.getEndsAt(), service.getOrigin(), service.getDestination(),
                service.getIntermediateStops(), service.getPassengerCount(),
                service.getAssignedVehicle() == null ? null : service.getAssignedVehicle().getRegistration(),
                service.getStatus(), service.getObservations(), service.getActualStartsAt(), service.getActualEndsAt(),
                service.getUpdatedAt());
    }
}
