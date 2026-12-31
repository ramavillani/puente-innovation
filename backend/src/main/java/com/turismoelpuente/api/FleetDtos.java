package com.turismoelpuente.api;

import com.turismoelpuente.fleet.VehicleStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;

public final class FleetDtos {
    private FleetDtos() {}
    public record VehicleRequest(@NotBlank @Size(max = 12) String registration,
                                 @NotBlank @Size(max = 60) String unitType,
                                 @Size(max = 80) String brand, @Size(max = 100) String model,
                                 @Min(1950) @Max(2100) Integer modelYear, @Min(1) int passengerCapacity, @Min(0) int luggageCapacity,
                                 @NotNull VehicleStatus status, @Size(max = 1500) String observations,
                                 @Size(max = 500) String documentation, LocalDate documentationExpiresAt,
                                 @Size(max = 1500) String maintenanceInfo) {}
    public record VehicleStatusRequest(@NotNull VehicleStatus status) {}
    public record VehicleResponse(Long id, String registration, String unitType, String brand, String model,
                                  Integer modelYear, int passengerCapacity, int luggageCapacity, VehicleStatus status,
                                  String observations, String documentation, LocalDate documentationExpiresAt,
                                  String maintenanceInfo, Instant createdAt, Instant updatedAt,
                                  String createdBy, String updatedBy) {}
    public record DriverRequest(@NotBlank @Size(max = 160) String fullName, @NotBlank @Size(max = 20) String dni,
                                @Size(max = 40) String phone, @Email @Size(max = 254) String email,
                                @Size(max = 40) String licenseNumber, @Size(max = 60) String licenseCategory,
                                LocalDate licenseExpiresAt, boolean active, @Size(max = 1500) String observations,
                                @Size(max = 400000) String photoData, boolean createAppAccess) {
        public DriverRequest(String fullName, String dni, String phone, String email, String licenseNumber,
                             String licenseCategory, LocalDate licenseExpiresAt, boolean active, String observations) {
            this(fullName, dni, phone, email, licenseNumber, licenseCategory, licenseExpiresAt, active, observations, null, false);
        }
        public DriverRequest(String fullName, String dni, String phone, String email, String licenseNumber,
                             String licenseCategory, LocalDate licenseExpiresAt, boolean active, String observations, String photoData) {
            this(fullName, dni, phone, email, licenseNumber, licenseCategory, licenseExpiresAt, active, observations, photoData, false);
        }
    }
    public record DriverStatusRequest(@NotNull Boolean active) {}
    public record DriverResponse(Long id, String fullName, String dni, String phone, String email,
                                 String licenseNumber, String licenseCategory, LocalDate licenseExpiresAt,
                                 boolean active, String observations, Instant createdAt, Instant updatedAt,
                                 String createdBy, String updatedBy, String photoData) {}
}
