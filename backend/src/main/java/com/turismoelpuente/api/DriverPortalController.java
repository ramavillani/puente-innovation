package com.turismoelpuente.api;

import java.time.LocalDate;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import static com.turismoelpuente.api.DriverPortalDtos.*;

@RestController
@RequestMapping("/api/driver-portal")
@PreAuthorize("hasRole('CONDUCTOR')")
public class DriverPortalController {
    private final DriverPortalService portal;
    public DriverPortalController(DriverPortalService portal) { this.portal = portal; }

    @GetMapping("/services")
    public List<DriverServiceResponse> services(@RequestParam LocalDate from, @RequestParam LocalDate to,
                                                Authentication authentication) {
        return portal.servicesFor(authentication.getName(), from, to);
    }
}
