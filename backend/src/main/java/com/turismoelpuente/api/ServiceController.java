package com.turismoelpuente.api;

import com.turismoelpuente.service.ServiceStatus;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.ServiceDtos.*;

@RestController
@RequestMapping("/api/services")
@PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR')")
public class ServiceController {
    private final ServiceManagementService services;
    public ServiceController(ServiceManagementService services) { this.services = services; }
    @GetMapping public List<ServiceResponse> list(@RequestParam LocalDate from, @RequestParam LocalDate to,
                                                   @RequestParam(required = false) String search,
                                                   @RequestParam(required = false) ServiceStatus status) {
        return services.list(from, to, search, status);
    }
    @GetMapping("/history") public List<ServiceResponse> history(@RequestParam(required = false) Long vehicleId,
                                                                    @RequestParam(required = false) Long driverId) {
        return services.history(vehicleId, driverId);
    }
    @PostMapping public ResponseEntity<ServiceResponse> create(@Valid @RequestBody ServiceRequest request, Authentication authentication) {
        ServiceResponse created = services.create(request, authentication.getName());
        return ResponseEntity.created(URI.create("/api/services/" + created.id())).body(created);
    }
    @PutMapping("/{id}") public ServiceResponse update(@PathVariable long id, @Valid @RequestBody ServiceRequest request, Authentication authentication) {
        return services.update(id, request, authentication.getName());
    }
    @PatchMapping("/{id}/status") public ServiceResponse setStatus(@PathVariable long id, @Valid @RequestBody ServiceStatusRequest request, Authentication authentication) {
        return services.setStatus(id, request.status(), authentication.getName());
    }
}
