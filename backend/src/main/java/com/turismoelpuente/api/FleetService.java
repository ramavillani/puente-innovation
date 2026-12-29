package com.turismoelpuente.api;

import com.turismoelpuente.fleet.VehicleEntity;
import com.turismoelpuente.fleet.VehicleRepository;
import com.turismoelpuente.fleet.VehicleStatus;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.FleetDtos.*;

@Service
@Transactional
public class FleetService {
    private final VehicleRepository vehicles;
    private final UserRepository users;
    private final AuditLogService audit;
    public FleetService(VehicleRepository vehicles, UserRepository users, AuditLogService audit) {
        this.vehicles = vehicles; this.users = users; this.audit = audit;
    }
    @Transactional(readOnly = true) public List<VehicleResponse> list(String search) {
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        return vehicles.search(term).stream().map(FleetService::response).toList();
    }
    public VehicleResponse create(VehicleRequest request, String actorEmail) {
        Fields fields = fields(request);
        checkRegistration(fields.registration(), null);
        VehicleEntity vehicle = vehicles.save(new VehicleEntity(fields.registration(), fields.unitType(), fields.brand(), fields.model(),
                fields.modelYear(), fields.passengerCapacity(), fields.luggageCapacity(), fields.status(), fields.observations(),
                fields.documentation(), fields.documentationExpiresAt(), fields.maintenanceInfo(), actor(actorEmail)));
        audit.record(actorEmail, "CREATED", "VEHICLE", vehicle.getId());
        return response(vehicle);
    }
    public VehicleResponse update(long id, VehicleRequest request, String actorEmail) {
        VehicleEntity vehicle = vehicles.findById(id).orElseThrow(() -> new EntityNotFoundException("Vehículo no encontrado"));
        Fields fields = fields(request);
        checkRegistration(fields.registration(), id);
        vehicle.update(fields.registration(), fields.unitType(), fields.brand(), fields.model(), fields.modelYear(),
                fields.passengerCapacity(), fields.luggageCapacity(), fields.status(), fields.observations(),
                fields.documentation(), fields.documentationExpiresAt(), fields.maintenanceInfo(), actor(actorEmail));
        audit.record(actorEmail, "UPDATED", "VEHICLE", id);
        return response(vehicle);
    }
    public VehicleResponse setStatus(long id, VehicleStatus status, String actorEmail) {
        VehicleEntity vehicle = vehicles.findById(id).orElseThrow(() -> new EntityNotFoundException("Vehículo no encontrado"));
        vehicle.setStatus(status, actor(actorEmail));
        audit.record(actorEmail, "STATUS_CHANGED", "VEHICLE", id);
        return response(vehicle);
    }
    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private void checkRegistration(String registration, Long currentId) {
        vehicles.findByRegistrationIgnoreCase(registration).filter(existing -> !existing.getId().equals(currentId))
                .ifPresent(existing -> { throw new IllegalArgumentException("Ya existe un vehículo con esa patente"); });
    }
    private static Fields fields(VehicleRequest request) {
        String registration = request.registration().replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
        if (registration.isBlank()) throw new IllegalArgumentException("Ingresá una patente válida");
        return new Fields(registration, request.unitType().strip(), clean(request.brand()), clean(request.model()), request.modelYear(),
                request.passengerCapacity(), request.luggageCapacity(), request.status(), clean(request.observations()),
                clean(request.documentation()), request.documentationExpiresAt(), clean(request.maintenanceInfo()));
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }
    private static VehicleResponse response(VehicleEntity vehicle) {
        return new VehicleResponse(vehicle.getId(), vehicle.getRegistration(), vehicle.getUnitType(), vehicle.getBrand(), vehicle.getModel(),
                vehicle.getModelYear(), vehicle.getPassengerCapacity(), vehicle.getLuggageCapacity(), vehicle.getStatus(),
                vehicle.getObservations(), vehicle.getDocumentation(), vehicle.getDocumentationExpiresAt(), vehicle.getMaintenanceInfo(),
                vehicle.getCreatedAt(), vehicle.getUpdatedAt(), vehicle.getCreatedByName(), vehicle.getUpdatedByName());
    }
    private record Fields(String registration, String unitType, String brand, String model, Integer modelYear,
                          int passengerCapacity, int luggageCapacity, VehicleStatus status, String observations,
                          String documentation, java.time.LocalDate documentationExpiresAt, String maintenanceInfo) {}
}
