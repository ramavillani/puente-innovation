package com.turismoelpuente.api;

import com.turismoelpuente.security.JwtService;
import com.turismoelpuente.user.RoleRepository;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import com.turismoelpuente.security.RoleName;
import java.time.Duration;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.turismoelpuente.api.AuthDtos.*;

@Service
public class AuthService {
    private final AuthenticationManager authenticationManager;
    private final JwtService jwt;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final Duration expiration;
    public AuthService(AuthenticationManager authenticationManager, JwtService jwt, UserRepository users,
                       RoleRepository roles, PasswordEncoder encoder,
                       @Value("${app.security.jwt.expiration:PT8H}") Duration expiration) {
        this.authenticationManager = authenticationManager; this.jwt = jwt; this.users = users;
        this.roles = roles; this.encoder = encoder; this.expiration = expiration;
    }
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        UserEntity user = users.findByEmailIgnoreCase(email).orElseThrow();
        return new LoginResponse(jwt.issue(user), "Bearer", expiration.toSeconds(), response(user));
    }
    public UserResponse current(String email) {
        return users.findByEmailIgnoreCase(email).map(AuthService::response).orElseThrow();
    }
    @Transactional public void changePassword(String email, ChangePasswordRequest request) {
        UserEntity user = users.findByEmailIgnoreCase(email).orElseThrow();
        if (!encoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("La contraseña actual no coincide");
        }
        if (encoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("La nueva contraseña debe ser distinta a la actual");
        }
        user.setPasswordHash(encoder.encode(request.newPassword()));
    }
    @Transactional public UserResponse create(CreateUserRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) throw new IllegalArgumentException("Ya existe un usuario con ese email");
        var assignedRoles = request.roles().stream().map(name -> roles.findByName(name)
                .orElseThrow(() -> new IllegalStateException("Rol no configurado: " + name))).collect(Collectors.toSet());
        return response(users.save(new UserEntity(email, encoder.encode(request.password()), request.fullName().trim(), assignedRoles)));
    }
    @Transactional public UserResponse update(long id, UpdateUserRequest request, String actorEmail) {
        UserEntity user = users.findById(id).orElseThrow(() -> new IllegalArgumentException("No se encontró el usuario"));
        var assignedRoles = request.roles().stream().map(name -> roles.findByName(name)
                .orElseThrow(() -> new IllegalStateException("Rol no configurado: " + name))).collect(Collectors.toSet());
        boolean actor = user.getEmail().equalsIgnoreCase(actorEmail);
        boolean removingAdmin = user.isEnabled() && hasRole(user, RoleName.ADMIN)
                && request.roles().stream().noneMatch(role -> role == RoleName.ADMIN);
        if (actor && request.roles().stream().noneMatch(role -> role == RoleName.ADMIN)) {
            throw new IllegalArgumentException("No podés quitarte tu propio rol ADMIN");
        }
        if (removingAdmin) ensureAnotherActiveAdmin(id);
        user.setFullName(request.fullName().trim());
        user.setRoles(assignedRoles);
        return response(user);
    }
    @Transactional public UserResponse setEnabled(long id, boolean enabled, String actorEmail) {
        UserEntity user = users.findById(id).orElseThrow(() -> new IllegalArgumentException("No se encontró el usuario"));
        if (!enabled && user.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new IllegalArgumentException("No podés desactivar tu propia cuenta");
        }
        if (!enabled && user.isEnabled() && hasRole(user, RoleName.ADMIN)) ensureAnotherActiveAdmin(id);
        user.setEnabled(enabled);
        return response(user);
    }
    @Transactional(readOnly = true) public java.util.List<UserResponse> list() { return users.findAll().stream().map(AuthService::response).toList(); }
    private void ensureAnotherActiveAdmin(long excludedId) {
        boolean anotherAdminExists = users.findAll().stream()
                .anyMatch(user -> !user.getId().equals(excludedId) && user.isEnabled() && hasRole(user, RoleName.ADMIN));
        if (!anotherAdminExists) throw new IllegalArgumentException("Debe quedar al menos un usuario ADMIN activo");
    }
    private static boolean hasRole(UserEntity user, RoleName role) {
        return user.getRoles().stream().anyMatch(assigned -> assigned.getName() == role);
    }
    private static UserResponse response(UserEntity user) {
        Set<com.turismoelpuente.security.RoleName> names = user.getRoles().stream().map(r -> r.getName()).collect(Collectors.toSet());
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName(), names, user.isEnabled());
    }
}
