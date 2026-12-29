package com.turismoelpuente.api;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.client.ClientRepository;
import com.turismoelpuente.client.ClientType;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.ClientDtos.*;

@Service
@Transactional
public class ClientService {
    private final ClientRepository clients;

    public ClientService(ClientRepository clients) { this.clients = clients; }

    @Transactional(readOnly = true)
    public List<ClientResponse> list(String search) {
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        return clients.search(term).stream().map(ClientService::response).toList();
    }

    public ClientResponse create(ClientRequest request) {
        Fields fields = fields(request);
        checkTaxId(fields.taxId(), null);
        return response(clients.save(new ClientEntity(fields.type(), fields.name(), fields.contactName(), fields.email(),
                fields.phone(), fields.taxId(), fields.notes())));
    }

    public ClientResponse update(long id, ClientRequest request) {
        ClientEntity client = clients.findById(id).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        Fields fields = fields(request);
        checkTaxId(fields.taxId(), id);
        client.update(fields.type(), fields.name(), fields.contactName(), fields.email(), fields.phone(), fields.taxId(), fields.notes());
        return response(client);
    }

    public ClientResponse setActive(long id, boolean active) {
        ClientEntity client = clients.findById(id).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        client.setActive(active);
        return response(client);
    }

    private void checkTaxId(String taxId, Long currentId) {
        if (taxId == null) return;
        clients.findByTaxIdIgnoreCase(taxId).filter(existing -> !existing.getId().equals(currentId))
                .ifPresent(existing -> { throw new IllegalArgumentException("Ya existe un cliente con ese CUIT/CUIL"); });
    }

    private static Fields fields(ClientRequest request) {
        return new Fields(request.type(), request.name().strip(), clean(request.contactName()), clean(request.email()),
                clean(request.phone()), clean(request.taxId()), clean(request.notes()));
    }

    private static String clean(String value) {
        if (value == null || value.isBlank()) return null;
        return value.strip();
    }

    private static ClientResponse response(ClientEntity client) {
        return new ClientResponse(client.getId(), client.getType(), client.getName(), client.getContactName(), client.getEmail(),
                client.getPhone(), client.getTaxId(), client.getNotes(), client.isActive(), client.getCreatedAt(), client.getUpdatedAt());
    }

    private record Fields(ClientType type, String name, String contactName, String email, String phone, String taxId, String notes) {}
}
