package com.turismoelpuente.api;

import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.AuthDtos.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {
    private final AuthService auth;
    public UserAdminController(AuthService auth) { this.auth = auth; }
    @GetMapping public List<UserResponse> list() { return auth.list(); }
    @PostMapping public ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest request) {
        UserResponse created = auth.create(request);
        return ResponseEntity.created(URI.create("/api/users/" + created.id())).body(created);
    }
    @PutMapping("/{id}") public UserResponse update(@PathVariable long id, @Valid @RequestBody UpdateUserRequest request, Authentication authentication) {
        return auth.update(id, request, authentication.getName());
    }
    @PatchMapping("/{id}/status") public UserResponse setStatus(@PathVariable long id, @Valid @RequestBody UserStatusRequest request, Authentication authentication) {
        return auth.setEnabled(id, request.enabled(), authentication.getName());
    }
}
