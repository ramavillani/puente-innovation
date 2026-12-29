package com.turismoelpuente.api;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.AuthDtos.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth) { this.auth = auth; }
    @PostMapping("/login") public LoginResponse login(@Valid @RequestBody LoginRequest request) { return auth.login(request); }
    @GetMapping("/me") public UserResponse current(Authentication authentication) { return auth.current(authentication.getName()); }
    @PostMapping("/change-password")
    public Map<String, String> changePassword(Authentication authentication, @Valid @RequestBody ChangePasswordRequest request) {
        auth.changePassword(authentication.getName(), request);
        return Map.of("message", "Contraseña actualizada");
    }
}
