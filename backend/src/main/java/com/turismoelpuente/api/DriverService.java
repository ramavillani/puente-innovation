package com.turismoelpuente.api;

import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.driver.DriverRepository;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.RoleRepository;
import com.turismoelpuente.user.UserRepository;
import com.turismoelpuente.security.RoleName;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.FleetDtos.*;

@Service
@Transactional
public class DriverService {
    private final DriverRepository drivers;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService audit;
    public DriverService(DriverRepository drivers, UserRepository users, RoleRepository roles,
                         PasswordEncoder passwordEncoder, AuditLogService audit) {
        this.drivers = drivers; this.users = users; this.roles = roles; this.passwordEncoder = passwordEncoder; this.audit = audit;
    }
    @Transactional(readOnly = true) public List<DriverResponse> list(String search) {
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        return drivers.search(term).stream().map(DriverService::response).toList();
    }
    public DriverResponse create(DriverRequest request, String actorEmail) {
        Fields fields = fields(request);
        checkDni(fields.dni(), null);
        DriverEntity driver = drivers.save(new DriverEntity(fields.fullName(), fields.dni(), fields.phone(), fields.email(),
                fields.licenseNumber(), fields.licenseCategory(), fields.licenseExpiresAt(), fields.observations(), fields.photoData(), actor(actorEmail)));
        audit.record(actorEmail, "CREATED", "DRIVER", driver.getId());
        if (request.createAppAccess()) createAppAccess(driver, actorEmail);
        return response(driver);
    }
    public DriverResponse update(long id, DriverRequest request, String actorEmail) {
        DriverEntity driver = drivers.findById(id).orElseThrow(() -> new EntityNotFoundException("Conductor no encontrado"));
        Fields fields = fields(request);
        checkDni(fields.dni(), id);
        driver.update(fields.fullName(), fields.dni(), fields.phone(), fields.email(), fields.licenseNumber(),
                fields.licenseCategory(), fields.licenseExpiresAt(), request.active(), fields.observations(), fields.photoData(), actor(actorEmail));
        if (request.createAppAccess()) createAppAccess(driver, actorEmail);
        audit.record(actorEmail, "UPDATED", "DRIVER", id);
        return response(driver);
    }
    public DriverResponse setActive(long id, boolean active, String actorEmail) {
        DriverEntity driver = drivers.findById(id).orElseThrow(() -> new EntityNotFoundException("Conductor no encontrado"));
        driver.setActive(active, actor(actorEmail));
        audit.record(actorEmail, "STATUS_CHANGED", "DRIVER", id);
        return response(driver);
    }
    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private void createAppAccess(DriverEntity driver, String actorEmail) {
        if (driver.getEmail() == null) throw new IllegalArgumentException("Ingresá el email del conductor para crear su acceso a la app");
        if (driver.getPortalUser() != null) return;
        String email = driver.getEmail().trim().toLowerCase(Locale.ROOT);
        var driverRole = roles.findByName(RoleName.CONDUCTOR)
                .orElseThrow(() -> new IllegalStateException("El rol CONDUCTOR no está configurado"));
        UserEntity account = users.findByEmailIgnoreCase(email).orElse(null);
        if (account != null && account.getRoles().stream().noneMatch(role -> role.getName() == RoleName.CONDUCTOR)) {
            throw new IllegalArgumentException("Ya existe un usuario con ese email y no tiene el rol Conductor");
        }
        if (account == null) account = users.save(new UserEntity(email, passwordEncoder.encode(driver.getDni()),
                driver.getFullName(), Set.of(driverRole)));
        driver.setPortalUser(account);
        audit.record(actorEmail, "CREATED", "DRIVER_USER", account.getId());
    }
    private void checkDni(String dni, Long currentId) {
        drivers.findByDniIgnoreCase(dni).filter(existing -> !existing.getId().equals(currentId))
                .ifPresent(existing -> { throw new IllegalArgumentException("Ya existe un conductor con ese DNI"); });
    }
    private static Fields fields(DriverRequest request) {
        String dni = request.dni().replaceAll("[^0-9A-Za-z]", "").toUpperCase(Locale.ROOT);
        if (dni.isBlank()) throw new IllegalArgumentException("Ingresá un DNI válido");
        return new Fields(request.fullName().strip(), dni, normalizePhone(request.phone()), clean(request.email()), clean(request.licenseNumber()),
                clean(request.licenseCategory()), request.licenseExpiresAt(), clean(request.observations()), cleanPhoto(request.photoData()));
    }
    private static String normalizePhone(String value) {
        String phone = clean(value);
        if (phone == null) return null;
        if (!phone.matches("[0-9+().\\s-]+")) throw new IllegalArgumentException("El teléfono solo puede contener números y separadores");
        String digits = phone.replaceAll("\\D", "");
        if (!digits.matches("11[0-9]{8}")) throw new IllegalArgumentException("El teléfono debe tener 11 y ocho dígitos más (10 dígitos en total)");
        return digits;
    }
    private static String cleanPhoto(String value) {
        String photo = clean(value);
        if (photo == null) return null;
        if (photo.length() > 400_000 || !photo.matches("^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$")) {
            throw new IllegalArgumentException("La foto no tiene un formato válido o supera el tamaño permitido");
        }
        return photo;
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }
    private static DriverResponse response(DriverEntity driver) {
        return new DriverResponse(driver.getId(), driver.getFullName(), driver.getDni(), driver.getPhone(), driver.getEmail(),
                driver.getLicenseNumber(), driver.getLicenseCategory(), driver.getLicenseExpiresAt(), driver.isActive(),
                driver.getObservations(), driver.getCreatedAt(), driver.getUpdatedAt(), driver.getCreatedByName(), driver.getUpdatedByName(), driver.getPhotoData());
    }
    private record Fields(String fullName, String dni, String phone, String email, String licenseNumber,
                          String licenseCategory, java.time.LocalDate licenseExpiresAt, String observations, String photoData) {}
}
