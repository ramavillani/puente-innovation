package com.turismoelpuente.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import com.turismoelpuente.client.ClientType;

public final class ClientDtos {
    private ClientDtos() {}

    public record ClientRequest(
            @NotNull ClientType type,
            @NotBlank @Size(max = 160) String name,
            @Size(max = 160) String contactName,
            @Email @Size(max = 254) String email,
            @Size(max = 40) String phone,
            @Size(max = 20) String taxId,
            @Size(max = 1500) String notes) {}

    public record ClientStatusRequest(boolean active) {}

    public record ClientResponse(Long id, ClientType type, String name, String contactName, String email, String phone,
                                 String taxId, String notes, boolean active, Instant createdAt, Instant updatedAt) {}
}
