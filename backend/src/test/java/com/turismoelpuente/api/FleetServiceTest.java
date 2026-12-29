package com.turismoelpuente.api;

import com.turismoelpuente.fleet.VehicleEntity;
import com.turismoelpuente.fleet.VehicleRepository;
import com.turismoelpuente.fleet.VehicleStatus;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FleetServiceTest {
    @Mock VehicleRepository vehicles;
    @Mock UserRepository users;
    @Mock AuditLogService audit;
    @Mock UserEntity actor;
    @Mock VehicleEntity saved;
    @InjectMocks FleetService service;

    @Test void normalizesRegistrationAndKeepsIndependentCapacities() {
        when(vehicles.findByRegistrationIgnoreCase("AB123CD")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("operador@example.com")).thenReturn(Optional.of(actor));
        when(saved.getId()).thenReturn(42L);
        when(vehicles.save(any())).thenReturn(saved);
        var request = new FleetDtos.VehicleRequest("ab 123 cd", "Bus 46", "Mercedes", "O500", 2022,
                45, 30, VehicleStatus.DISPONIBLE, null, "VTV", null, null);

        service.create(request, "operador@example.com");

        ArgumentCaptor<VehicleEntity> captor = ArgumentCaptor.forClass(VehicleEntity.class);
        verify(vehicles).save(captor.capture());
        assertEquals("AB123CD", captor.getValue().getRegistration());
        assertEquals(45, captor.getValue().getPassengerCapacity());
        assertEquals(30, captor.getValue().getLuggageCapacity());
        verify(audit).record("operador@example.com", "CREATED", "VEHICLE", 42L);
    }

    @Test void rejectsDuplicateRegistration() {
        when(vehicles.findByRegistrationIgnoreCase("AB123CD")).thenReturn(Optional.of(mock(VehicleEntity.class)));
        var request = new FleetDtos.VehicleRequest("AB-123-CD", "Bus 46", null, null, null,
                45, 0, VehicleStatus.DISPONIBLE, null, null, null, null);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.create(request, "operador@example.com"));
        assertEquals("Ya existe un vehículo con esa patente", error.getMessage());
        verifyNoInteractions(users, audit);
        verify(vehicles, never()).save(any());
    }
}
