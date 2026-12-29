package com.turismoelpuente.api;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.FleetDtos.*;

@RestController
@RequestMapping("/api/drivers")
@PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR')")
public class DriverController {
    private final DriverService drivers;
    public DriverController(DriverService drivers) { this.drivers = drivers; }
    @GetMapping public List<DriverResponse> list(@RequestParam(required = false) String search) { return drivers.list(search); }
    @PostMapping public ResponseEntity<DriverResponse> create(@Valid @RequestBody DriverRequest request, Authentication authentication) {
        DriverResponse created = drivers.create(request, authentication.getName());
        return ResponseEntity.created(URI.create("/api/drivers/" + created.id())).body(created);
    }
    @PutMapping("/{id}") public DriverResponse update(@PathVariable long id, @Valid @RequestBody DriverRequest request, Authentication authentication) {
        return drivers.update(id, request, authentication.getName());
    }
    @PatchMapping("/{id}/status") public DriverResponse setStatus(@PathVariable long id, @Valid @RequestBody DriverStatusRequest request, Authentication authentication) {
        return drivers.setActive(id, request.active(), authentication.getName());
    }
}
