package com.turismoelpuente.api;

import com.turismoelpuente.settlement.SettlementStatus;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.DriverSettlementDtos.*;

@RestController
@RequestMapping("/api/settlements")
@PreAuthorize("hasRole('ADMIN')")
public class DriverSettlementController {
    private final DriverSettlementService service;
    public DriverSettlementController(DriverSettlementService service) { this.service = service; }
    @GetMapping public List<SettlementResponse> list(@RequestParam String month) { return service.list(month); }
    @PutMapping("/rates/{driverId}") public Map<String, String> saveRate(@PathVariable long driverId, @Valid @RequestBody RateRequest request, Authentication authentication) {
        service.saveRate(driverId, request, authentication.getName());
        return Map.of("message", "Tarifa guardada");
    }
    @PostMapping("/{driverId}/calculate") public SettlementResponse calculate(@PathVariable long driverId, @RequestParam String month, Authentication authentication) {
        return service.calculate(driverId, month, authentication.getName());
    }
    @PatchMapping("/{id}/status") public SettlementResponse setStatus(@PathVariable long id, @Valid @RequestBody StatusRequest request, Authentication authentication) {
        if (request.status() == SettlementStatus.BORRADOR) throw new IllegalArgumentException("El estado borrador no se puede volver a seleccionar");
        return service.setStatus(id, request.status(), authentication.getName());
    }
}
