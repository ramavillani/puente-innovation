package com.turismoelpuente.api;

import com.turismoelpuente.security.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Set;

public final class AuthDtos {
    private AuthDtos() {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record LoginResponse(String accessToken, String tokenType, long expiresInSeconds, UserResponse user) {}
    public record UserResponse(Long id, String email, String fullName, Set<RoleName> roles, boolean enabled) {}
    public record UserStatusRequest(@NotNull Boolean enabled) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Size(min = 12, max = 100) String newPassword) {}
    public record CreateUserRequest(@NotBlank @Email @Size(max = 254) String email,
                                    @NotBlank @Size(min = 12, max = 100) String password,
                                    @NotBlank @Size(max = 160) String fullName,
                                    @NotNull @NotEmpty Set<RoleName> roles) {}
    public record UpdateUserRequest(@NotBlank @Size(max = 160) String fullName,
                                    @NotNull @NotEmpty Set<RoleName> roles) {}
}
