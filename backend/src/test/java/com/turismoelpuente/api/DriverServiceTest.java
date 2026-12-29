package com.turismoelpuente.api;

import com.turismoelpuente.driver.DriverEntity;
import com.turismoelpuente.driver.DriverRepository;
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
class DriverServiceTest {
    @Mock DriverRepository drivers;
    @Mock UserRepository users;
    @Mock AuditLogService audit;
    @Mock UserEntity actor;
    @Mock DriverEntity saved;
    @InjectMocks DriverService service;

    @Test void normalizesDniAndRecordsActor() {
        when(drivers.findByDniIgnoreCase("12345678")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(actor));
        when(saved.getId()).thenReturn(9L);
        when(drivers.save(any())).thenReturn(saved);
        var request = new FleetDtos.DriverRequest("Ana Pérez", "12.345.678", "11 5555 1234", null,
                "LIC-1", "D", null, true, null);

        service.create(request, "admin@example.com");

        ArgumentCaptor<DriverEntity> captor = ArgumentCaptor.forClass(DriverEntity.class);
        verify(drivers).save(captor.capture());
        assertEquals("12345678", captor.getValue().getDni());
        assertEquals("1155551234", captor.getValue().getPhone());
        verify(audit).record("admin@example.com", "CREATED", "DRIVER", 9L);
    }

    @Test void rejectsPhoneWithoutElevenAndEightFollowingDigits() {
        var request = new FleetDtos.DriverRequest("Ana Pérez", "12345678", "11 555 1234", null,
                null, null, null, true, null);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.create(request, "admin@example.com"));
        assertEquals("El teléfono debe tener 11 y ocho dígitos más (10 dígitos en total)", error.getMessage());
        verifyNoInteractions(users, audit);
        verify(drivers, never()).save(any());
    }

    @Test void rejectsDuplicateDni() {
        when(drivers.findByDniIgnoreCase("12345678")).thenReturn(Optional.of(mock(DriverEntity.class)));
        var request = new FleetDtos.DriverRequest("Ana Pérez", "12.345.678", null, null,
                null, null, null, true, null);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.create(request, "admin@example.com"));
        assertEquals("Ya existe un conductor con ese DNI", error.getMessage());
        verifyNoInteractions(users, audit);
        verify(drivers, never()).save(any());
    }
}
