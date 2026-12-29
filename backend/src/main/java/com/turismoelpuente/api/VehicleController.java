package com.turismoelpuente.api;

import com.turismoelpuente.fleet.VehicleStatus;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.FleetDtos.*;

@RestController
@RequestMapping("/api/vehicles")
@PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR')")
public class VehicleController {
    private final FleetService fleet;
    public VehicleController(FleetService fleet) { this.fleet = fleet; }
    @GetMapping public List<VehicleResponse> list(@RequestParam(required = false) String search) { return fleet.list(search); }
    @PostMapping public ResponseEntity<VehicleResponse> create(@Valid @RequestBody VehicleRequest request, Authentication authentication) {
        VehicleResponse created = fleet.create(request, authentication.getName());
        return ResponseEntity.created(URI.create("/api/vehicles/" + created.id())).body(created);
    }
    @PutMapping("/{id}") public VehicleResponse update(@PathVariable long id, @Valid @RequestBody VehicleRequest request, Authentication authentication) {
        return fleet.update(id, request, authentication.getName());
    }
    @PatchMapping("/{id}/status") public VehicleResponse setStatus(@PathVariable long id, @Valid @RequestBody VehicleStatusRequest request, Authentication authentication) {
        return fleet.setStatus(id, request.status(), authentication.getName());
    }
}
