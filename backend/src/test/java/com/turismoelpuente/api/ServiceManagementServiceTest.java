package com.turismoelpuente.api;

import com.turismoelpuente.client.ClientRepository;
import com.turismoelpuente.driver.DriverRepository;
import com.turismoelpuente.fleet.VehicleRepository;
import com.turismoelpuente.quote.QuoteRepository;
import com.turismoelpuente.service.ServiceRepository;
import com.turismoelpuente.user.UserRepository;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class ServiceManagementServiceTest {
    @Mock ServiceRepository services;
    @Mock ClientRepository clients;
    @Mock UserRepository users;
    @Mock VehicleRepository vehicles;
    @Mock DriverRepository drivers;
    @Mock QuoteRepository quotes;
    @Mock AuditLogService audit;
    @InjectMocks ServiceManagementService service;

    @Test void rejectsEndTimeThatDoesNotFollowStart() {
        LocalDateTime startsAt = LocalDateTime.of(2026, 5, 12, 8, 0);
        var request = new ServiceDtos.ServiceRequest(1L, "Corporativo", com.turismoelpuente.service.TripType.IDA,
                startsAt, startsAt, "Retiro", "Ezeiza", null, 4, 2, "Hiace", null, null, null, null,
                "ARS", com.turismoelpuente.service.ServiceStatus.PENDIENTE_ASIGNACION, null);

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.create(request, "operador@example.com"));
        assertEquals("La finalización estimada debe ser posterior al inicio", error.getMessage());
        verifyNoInteractions(services, clients, users, audit);
    }

    @Test void rejectsStartingTripWithoutVehicleAndDriver() {
        LocalDateTime startsAt = LocalDateTime.of(2026, 5, 12, 8, 0);
        var request = new ServiceDtos.ServiceRequest(1L, "Corporativo", com.turismoelpuente.service.TripType.IDA,
                startsAt, startsAt.plusHours(2), "Retiro", "Ezeiza", null, 4, 2, "Hiace", null, null, null, null,
                "ARS", com.turismoelpuente.service.ServiceStatus.EN_CURSO, null);
        var client = org.mockito.Mockito.mock(com.turismoelpuente.client.ClientEntity.class);
        var user = org.mockito.Mockito.mock(com.turismoelpuente.user.UserEntity.class);
        org.mockito.Mockito.when(clients.findById(1L)).thenReturn(java.util.Optional.of(client));
        org.mockito.Mockito.when(users.findByEmailIgnoreCase("operador@example.com")).thenReturn(java.util.Optional.of(user));
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.create(request, "operador@example.com"));
        assertEquals("Antes de iniciar el viaje, asigná un vehículo y un conductor", error.getMessage());
        verifyNoInteractions(vehicles, drivers, audit);
    }

    @Test void rejectsReversedCalendarRange() {
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> service.list(java.time.LocalDate.of(2026, 5, 13), java.time.LocalDate.of(2026, 5, 12), "", null));
        assertEquals("El período de búsqueda no es válido", error.getMessage());
        verifyNoInteractions(services);
    }
}
