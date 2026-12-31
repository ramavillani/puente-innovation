package com.turismoelpuente.api;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.client.ClientRepository;
import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.driver.DriverRepository;
import com.turismoelpuente.fleet.VehicleEntity;
import com.turismoelpuente.fleet.VehicleRepository;
import com.turismoelpuente.fleet.VehicleStatus;
import com.turismoelpuente.quote.QuoteEntity;
import com.turismoelpuente.quote.QuoteRepository;
import com.turismoelpuente.quote.QuoteStatus;
import com.turismoelpuente.service.ServiceEntity;
import com.turismoelpuente.service.ServiceRepository;
import com.turismoelpuente.service.ServiceStatus;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.ServiceDtos.*;

@Service
@Transactional
public class ServiceManagementService {
    private final ServiceRepository services;
    private final ClientRepository clients;
    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final DriverRepository drivers;
    private final QuoteRepository quotes;
    private final AuditLogService audit;
    public ServiceManagementService(ServiceRepository services, ClientRepository clients, UserRepository users,
                                    VehicleRepository vehicles, DriverRepository drivers, QuoteRepository quotes, AuditLogService audit) {
        this.services = services; this.clients = clients; this.users = users; this.vehicles = vehicles; this.drivers = drivers; this.quotes = quotes; this.audit = audit;
    }
    @Transactional(readOnly = true)
    public List<ServiceResponse> list(LocalDate from, LocalDate to, String search, ServiceStatus status) {
        if (to.isBefore(from)) throw new IllegalArgumentException("El período de búsqueda no es válido");
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        return services.search(from.atStartOfDay(), to.plusDays(1).atStartOfDay(), term, status)
                .stream().map(ServiceManagementService::response).toList();
    }
    @Transactional(readOnly = true)
    public List<ServiceResponse> history(Long vehicleId, Long driverId) {
        if ((vehicleId == null) == (driverId == null)) throw new IllegalArgumentException("Indicá un vehículo o un conductor para consultar su historial");
        if (vehicleId != null && !vehicles.existsById(vehicleId)) throw new EntityNotFoundException("Vehículo no encontrado");
        if (driverId != null && !drivers.existsById(driverId)) throw new EntityNotFoundException("Conductor no encontrado");
        return (vehicleId != null ? services.historyForVehicle(vehicleId) : services.historyForDriver(driverId))
                .stream().map(ServiceManagementService::response).toList();
    }
    public ServiceResponse create(ServiceRequest request, String actorEmail) {
        validateTimes(request.startsAt(), request.endsAt());
        validateActualTimes(request.actualStartsAt(), request.actualEndsAt(), request.status());
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        UserEntity actor = actor(actorEmail);
        Fields fields = fields(request);
        Assignment assignment = assignment(request, 0L);
        QuoteEntity quote = quote(request, null);
        validateBeforeStart(request.status(), assignment);
        ServiceEntity service = services.save(new ServiceEntity(client, fields.serviceType(), request.tripType(), request.startsAt(), request.endsAt(),
                fields.origin(), fields.destination(), fields.intermediateStops(), request.passengerCount(), request.luggageCount(),
                fields.requestedUnitType(), request.quotedAmount(), fields.currency(), request.status(), fields.observations(),
                assignment.vehicle(), assignment.driver(), quote, actor, request.actualStartsAt(), request.actualEndsAt()));
        if (quote != null) {
            quote.convertToService(service.getId(), actor);
            audit.record(actorEmail, "CONVERTED_TO_SERVICE", "QUOTE", quote.getId());
        }
        audit.record(actorEmail, "CREATED", "SERVICE", service.getId());
        return response(service);
    }
    public void linkToQuote(long serviceId, QuoteEntity quote, String actorEmail) {
        ServiceEntity service = services.findById(serviceId).orElseThrow(() -> new EntityNotFoundException("Servicio no encontrado"));
        service.linkQuote(quote);
        audit.record(actorEmail, "LINKED_TO_QUOTE", "SERVICE", serviceId);
    }
    public ServiceResponse update(long id, ServiceRequest request, String actorEmail) {
        validateTimes(request.startsAt(), request.endsAt());
        validateActualTimes(request.actualStartsAt(), request.actualEndsAt(), request.status());
        ServiceEntity service = services.findById(id).orElseThrow(() -> new EntityNotFoundException("Servicio no encontrado"));
        if (service.getQuote() != null && !Objects.equals(request.quoteId(), service.getQuote().getId())) {
            throw new IllegalArgumentException("No se puede desvincular ni reemplazar la cotización de origen");
        }
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        Fields fields = fields(request);
        Assignment assignment = assignment(request, id);
        QuoteEntity quote = quote(request, id);
        validateBeforeStart(request.status(), assignment);
        service.update(client, fields.serviceType(), request.tripType(), request.startsAt(), request.endsAt(), fields.origin(), fields.destination(),
                fields.intermediateStops(), request.passengerCount(), request.luggageCount(), fields.requestedUnitType(), request.quotedAmount(),
                fields.currency(), request.status(), fields.observations(), assignment.vehicle(), assignment.driver(), quote,
                actor(actorEmail), request.actualStartsAt(), request.actualEndsAt());
        if (quote != null) quote.convertToService(id, actor(actorEmail));
        audit.record(actorEmail, "UPDATED", "SERVICE", id);
        return response(service);
    }
    public ServiceResponse setStatus(long id, ServiceStatus status, String actorEmail) {
        ServiceEntity service = services.findById(id).orElseThrow(() -> new EntityNotFoundException("Servicio no encontrado"));
        if (status == ServiceStatus.FINALIZADO && service.getActualStartsAt() == null) {
            throw new IllegalArgumentException("Para registrar las horas trabajadas, cargá el inicio real antes de finalizar el servicio");
        }
        validateBeforeStart(status, new Assignment(service.getAssignedVehicle(), service.getAssignedDriver()));
        service.setStatus(status, actor(actorEmail));
        audit.record(actorEmail, "STATUS_CHANGED", "SERVICE", id);
        return response(service);
    }
    private static void validateTimes(LocalDateTime startsAt, LocalDateTime endsAt) {
        if (startsAt == null || endsAt == null || !endsAt.isAfter(startsAt)) {
            throw new IllegalArgumentException("La finalización estimada debe ser posterior al inicio");
        }
    }
    private static void validateActualTimes(LocalDateTime startsAt, LocalDateTime endsAt, ServiceStatus status) {
        if (status == ServiceStatus.FINALIZADO && startsAt == null) {
            throw new IllegalArgumentException("Para finalizar el servicio, registrá la hora real de inicio");
        }
        if (endsAt != null && (startsAt == null || !endsAt.isAfter(startsAt))) {
            throw new IllegalArgumentException("La hora real de finalización debe ser posterior a la hora real de inicio");
        }
    }
    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private Assignment assignment(ServiceRequest request, long serviceId) {
        VehicleEntity vehicle = request.assignedVehicleId() == null ? null : vehicles.findById(request.assignedVehicleId())
                .orElseThrow(() -> new EntityNotFoundException("Vehículo no encontrado"));
        DriverEntity driver = request.assignedDriverId() == null ? null : drivers.findById(request.assignedDriverId())
                .orElseThrow(() -> new EntityNotFoundException("Conductor no encontrado"));
        if (vehicle != null) {
            if (vehicle.getStatus() == VehicleStatus.MANTENIMIENTO || vehicle.getStatus() == VehicleStatus.FUERA_DE_SERVICIO) {
                throw new IllegalArgumentException("No se puede asignar un vehículo en mantenimiento o fuera de servicio");
            }
            if (vehicle.getPassengerCapacity() < request.passengerCount()) {
                throw new IllegalArgumentException("La capacidad del vehículo no alcanza para la cantidad de pasajeros");
            }
            if (services.hasVehicleOverlap(vehicle.getId(), serviceId, request.startsAt(), request.endsAt())) {
                throw new IllegalArgumentException("Ese vehículo ya tiene otro servicio en ese horario");
            }
        }
        if (driver != null) {
            if (!driver.isActive()) throw new IllegalArgumentException("No se puede asignar un conductor inactivo");
            if (driver.getLicenseExpiresAt() != null && driver.getLicenseExpiresAt().isBefore(request.startsAt().toLocalDate())) {
                throw new IllegalArgumentException("La licencia del conductor no estará vigente para la fecha del servicio");
            }
            if (services.hasDriverOverlap(driver.getId(), serviceId, request.startsAt(), request.endsAt())) {
                throw new IllegalArgumentException("Ese conductor ya tiene otro servicio en ese horario");
            }
        }
        return new Assignment(vehicle, driver);
    }
    private QuoteEntity quote(ServiceRequest request, Long serviceId) {
        if (request.quoteId() == null) return null;
        QuoteEntity quote = quotes.findByIdForUpdate(request.quoteId()).orElseThrow(() -> new EntityNotFoundException("Cotización no encontrada"));
        if (quote.getStatus() != QuoteStatus.ACEPTADA) throw new IllegalArgumentException("El servicio debe provenir de una cotización aceptada");
        if (quote.getConvertedServiceId() != null && !quote.getConvertedServiceId().equals(serviceId)) {
            throw new IllegalArgumentException("La cotización ya fue convertida en otro servicio");
        }
        return quote;
    }
    private static void validateBeforeStart(ServiceStatus status, Assignment assignment) {
        if (status == ServiceStatus.EN_CURSO && (assignment.vehicle() == null || assignment.driver() == null)) {
            throw new IllegalArgumentException("Antes de iniciar el viaje, asigná un vehículo y un conductor");
        }
    }
    private static Fields fields(ServiceRequest request) {
        return new Fields(request.serviceType().strip(), request.origin().strip(), request.destination().strip(), clean(request.intermediateStops()),
                clean(request.requestedUnitType()), request.currency().strip().toUpperCase(Locale.ROOT), clean(request.observations()));
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }
    private static ServiceResponse response(ServiceEntity service) {
        return new ServiceResponse(service.getId(), "S-" + String.format(Locale.ROOT, "%05d", service.getId()), service.getClient().getId(),
                service.getClient().getName(), service.getServiceType(), service.getTripType(), service.getStartsAt(), service.getEndsAt(),
                service.getOrigin(), service.getDestination(), service.getIntermediateStops(), service.getPassengerCount(), service.getLuggageCount(),
                service.getRequestedUnitType(), service.getAssignedVehicle() == null ? null : service.getAssignedVehicle().getId(),
                service.getAssignedVehicle() == null ? null : service.getAssignedVehicle().getRegistration(),
                service.getAssignedDriver() == null ? null : service.getAssignedDriver().getId(),
                service.getAssignedDriver() == null ? null : service.getAssignedDriver().getFullName(),
                service.getQuote() == null ? null : service.getQuote().getId(),
                service.getQuote() == null ? null : "C-" + String.format(Locale.ROOT, "%05d", service.getQuote().getId()),
                service.getQuotedAmount(), service.getCurrency(), service.getStatus(), service.getObservations(),
                service.getActualStartsAt(), service.getActualEndsAt(),
                service.getCreatedAt(), service.getUpdatedAt(), service.getCreatedByName(), service.getUpdatedByName());
    }
    private record Assignment(VehicleEntity vehicle, DriverEntity driver) {}
    private record Fields(String serviceType, String origin, String destination, String intermediateStops,
                          String requestedUnitType, String currency, String observations) {}
}
