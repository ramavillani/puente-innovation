package com.turismoelpuente.api;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.client.ClientRepository;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.ServiceDtos.*;

@Service
@Transactional
public class ServiceManagementService {
    private final ServiceRepository services;
    private final ClientRepository clients;
    private final UserRepository users;
    private final AuditLogService audit;
    public ServiceManagementService(ServiceRepository services, ClientRepository clients, UserRepository users, AuditLogService audit) {
        this.services = services; this.clients = clients; this.users = users; this.audit = audit;
    }
    @Transactional(readOnly = true)
    public List<ServiceResponse> list(LocalDate from, LocalDate to, String search, ServiceStatus status) {
        if (to.isBefore(from)) throw new IllegalArgumentException("El período de búsqueda no es válido");
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        return services.search(from.atStartOfDay(), to.plusDays(1).atStartOfDay(), term, status)
                .stream().map(ServiceManagementService::response).toList();
    }
    public ServiceResponse create(ServiceRequest request, String actorEmail) {
        validateTimes(request.startsAt(), request.endsAt());
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        UserEntity actor = actor(actorEmail);
        Fields fields = fields(request);
        ServiceEntity service = services.save(new ServiceEntity(client, fields.serviceType(), request.tripType(), request.startsAt(), request.endsAt(),
                fields.origin(), fields.destination(), fields.intermediateStops(), request.passengerCount(), request.luggageCount(),
                fields.requestedUnitType(), request.quotedAmount(), fields.currency(), request.status(), fields.observations(), actor));
        audit.record(actorEmail, "CREATED", "SERVICE", service.getId());
        return response(service);
    }
    public ServiceResponse update(long id, ServiceRequest request, String actorEmail) {
        validateTimes(request.startsAt(), request.endsAt());
        ServiceEntity service = services.findById(id).orElseThrow(() -> new EntityNotFoundException("Servicio no encontrado"));
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        Fields fields = fields(request);
        service.update(client, fields.serviceType(), request.tripType(), request.startsAt(), request.endsAt(), fields.origin(), fields.destination(),
                fields.intermediateStops(), request.passengerCount(), request.luggageCount(), fields.requestedUnitType(), request.quotedAmount(),
                fields.currency(), request.status(), fields.observations(), actor(actorEmail));
        audit.record(actorEmail, "UPDATED", "SERVICE", id);
        return response(service);
    }
    public ServiceResponse setStatus(long id, ServiceStatus status, String actorEmail) {
        ServiceEntity service = services.findById(id).orElseThrow(() -> new EntityNotFoundException("Servicio no encontrado"));
        service.setStatus(status, actor(actorEmail));
        audit.record(actorEmail, "STATUS_CHANGED", "SERVICE", id);
        return response(service);
    }
    private static void validateTimes(LocalDateTime startsAt, LocalDateTime endsAt) {
        if (startsAt == null || endsAt == null || !endsAt.isAfter(startsAt)) {
            throw new IllegalArgumentException("La finalización estimada debe ser posterior al inicio");
        }
    }
    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private static Fields fields(ServiceRequest request) {
        return new Fields(request.serviceType().strip(), request.origin().strip(), request.destination().strip(), clean(request.intermediateStops()),
                clean(request.requestedUnitType()), request.currency().strip().toUpperCase(Locale.ROOT), clean(request.observations()));
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }
    private static ServiceResponse response(ServiceEntity service) {
        return new ServiceResponse(service.getId(), "S-" + String.format(Locale.ROOT, "%05d", service.getId()), service.getClient().getId(),
                service.getClient().getName(), service.getServiceType(), service.getTripType(), service.getStartsAt(), service.getEndsAt(),
                service.getOrigin(), service.getDestination(), service.getIntermediateStops(), service.getPassengerCount(), service.getLuggageCount(),
                service.getRequestedUnitType(), service.getQuotedAmount(), service.getCurrency(), service.getStatus(), service.getObservations(),
                service.getCreatedAt(), service.getUpdatedAt(), service.getCreatedByName(), service.getUpdatedByName());
    }
    private record Fields(String serviceType, String origin, String destination, String intermediateStops,
                          String requestedUnitType, String currency, String observations) {}
}
