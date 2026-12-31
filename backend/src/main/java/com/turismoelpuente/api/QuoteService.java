package com.turismoelpuente.api;

import com.turismoelpuente.client.ClientEntity;
import com.turismoelpuente.client.ClientRepository;
import com.turismoelpuente.quote.QuoteEntity;
import com.turismoelpuente.quote.QuoteRepository;
import com.turismoelpuente.quote.QuoteStatus;
import com.turismoelpuente.quote.QuoteTripData;
import com.turismoelpuente.service.ServiceStatus;
import com.turismoelpuente.service.TripType;
import com.turismoelpuente.user.UserEntity;
import com.turismoelpuente.user.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.turismoelpuente.api.QuoteDtos.*;
import static com.turismoelpuente.api.ServiceDtos.ServiceRequest;

@Service
@Transactional
public class QuoteService {
    private final QuoteRepository quotes;
    private final ClientRepository clients;
    private final UserRepository users;
    private final ServiceManagementService services;
    private final AuditLogService audit;

    public QuoteService(QuoteRepository quotes, ClientRepository clients, UserRepository users,
                        ServiceManagementService services, AuditLogService audit) {
        this.quotes = quotes; this.clients = clients; this.users = users; this.services = services; this.audit = audit;
    }

    public List<QuoteResponse> list(String search, QuoteStatus status, String actorEmail) {
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        Long numberId = quoteId(term);
        LocalDate today = LocalDate.now();
        return quotes.search(term, numberId).stream().peek(quote -> {
            if (quote.getStatus() != QuoteStatus.ACEPTADA && quote.getStatus() != QuoteStatus.RECHAZADA
                    && quote.getStatus() != QuoteStatus.VENCIDA && quote.getValidUntil() != null
                    && quote.getValidUntil().isBefore(today)) {
                quote.markExpired();
                audit.record(actorEmail, "EXPIRED", "QUOTE", quote.getId());
            }
        }).filter(quote -> status == null || quote.getStatus() == status).map(QuoteService::response).toList();
    }

    public QuoteResponse create(QuoteRequest request, String actorEmail) {
        validate(request);
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        UserEntity actor = actor(actorEmail);
        Fields fields = fields(request);
        QuoteEntity quote = new QuoteEntity(client, request.source(), fields.serviceType(), request.tripType(),
                request.startsAt(), request.endsAt(), fields.origin(), fields.destination(), fields.intermediateStops(),
                request.passengerCount(), request.luggageCount(), fields.requestedUnitType(), request.quotedAmount(),
                fields.currency(), fields.commercialTerms(), request.validUntil(), request.status(), fields.internalObservations(), actor);
        quote.replaceTrips(trips(request));
        quote = quotes.save(quote);
        audit.record(actorEmail, "CREATED", "QUOTE", quote.getId());
        return response(quote);
    }

    public QuoteResponse update(long id, QuoteRequest request, String actorEmail) {
        validate(request);
        QuoteEntity quote = quotes.findByIdForUpdate(id).orElseThrow(() -> new EntityNotFoundException("Cotización no encontrada"));
        if (quote.getConvertedServiceId() != null) throw new IllegalArgumentException("La cotización ya fue convertida en servicio y no se puede editar");
        ClientEntity client = clients.findById(request.clientId()).orElseThrow(() -> new EntityNotFoundException("Cliente no encontrado"));
        Fields fields = fields(request);
        quote.update(client, request.source(), fields.serviceType(), request.tripType(), request.startsAt(), request.endsAt(),
                fields.origin(), fields.destination(), fields.intermediateStops(), request.passengerCount(), request.luggageCount(),
                fields.requestedUnitType(), request.quotedAmount(), fields.currency(), fields.commercialTerms(), request.validUntil(),
                request.status(), fields.internalObservations(), actor(actorEmail));
        quote.replaceTrips(trips(request));
        audit.record(actorEmail, "UPDATED", "QUOTE", id);
        return response(quote);
    }

    public QuoteResponse convertToService(long id, String actorEmail) {
        QuoteEntity quote = quotes.findByIdForUpdate(id).orElseThrow(() -> new EntityNotFoundException("Cotización no encontrada"));
        if (quote.getConvertedServiceId() != null) throw new IllegalArgumentException("La cotización ya fue convertida en servicio");
        if (quote.getStatus() != QuoteStatus.ACEPTADA) throw new IllegalArgumentException("Solo se pueden convertir cotizaciones aceptadas");
        String observations = quote.getCommercialTerms() == null || quote.getCommercialTerms().isBlank()
                ? "Viaje integrante de la cotización " + number(quote.getId())
                : "Cotización " + number(quote.getId()) + " · Condiciones: " + quote.getCommercialTerms();
        Long firstServiceId = null;
        for (var trip : quote.getTrips()) {
            ServiceRequest request = new ServiceRequest(quote.getClient().getId(), quote.getServiceType(), TripType.IDA,
                    trip.getStartsAt(), trip.getEndsAt(), trip.getOrigin(), trip.getDestination(), quote.getIntermediateStops(),
                    quote.getPassengerCount(), quote.getLuggageCount(), quote.getRequestedUnitType(), null, null, null,
                    firstServiceId == null ? quote.getQuotedAmount() : null, quote.getCurrency(), ServiceStatus.PENDIENTE_ASIGNACION, observations,
                    null, null);
            ServiceDtos.ServiceResponse service = services.create(request, actorEmail);
            services.linkToQuote(service.id(), quote, actorEmail);
            if (firstServiceId == null) firstServiceId = service.id();
        }
        quote.convertToService(firstServiceId, actor(actorEmail));
        audit.record(actorEmail, "CONVERTED_TO_SERVICES", "QUOTE", quote.getId());
        return response(quote);
    }

    private static void validate(QuoteRequest request) {
        if (request.trips() == null || request.trips().isEmpty()) throw new IllegalArgumentException("Agregá al menos un viaje a la cotización");
        for (int index = 0; index < request.trips().size(); index++) {
            if (!request.trips().get(index).endsAt().isAfter(request.trips().get(index).startsAt())) {
                throw new IllegalArgumentException("La finalización del viaje " + (index + 1) + " debe ser posterior al inicio");
            }
        }
        if ((request.status() == QuoteStatus.PRESUPUESTADA || request.status() == QuoteStatus.ENVIADA || request.status() == QuoteStatus.ACEPTADA)
                && request.quotedAmount() == null) throw new IllegalArgumentException("Ingresá el importe antes de presupuestar o aceptar la cotización");
        if (request.status() == QuoteStatus.ACEPTADA && request.validUntil() != null && request.validUntil().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("No se puede aceptar una cotización cuya vigencia terminó");
        }
    }

    private UserEntity actor(String email) { return users.findByEmailIgnoreCase(email).orElseThrow(); }
    private static Fields fields(QuoteRequest request) {
        return new Fields(request.serviceType().strip(), request.origin().strip(), request.destination().strip(), clean(request.intermediateStops()),
                clean(request.requestedUnitType()), request.currency().strip().toUpperCase(Locale.ROOT), clean(request.commercialTerms()),
                clean(request.internalObservations()));
    }
    private static List<QuoteTripData> trips(QuoteRequest request) {
        return request.trips().stream().map(trip -> new QuoteTripData(trip.startsAt(), trip.endsAt(), trip.origin(), trip.destination())).toList();
    }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.strip(); }
    private static Long quoteId(String term) {
        Matcher matcher = Pattern.compile("^c-(\\d+)$", Pattern.CASE_INSENSITIVE).matcher(term);
        if (!matcher.matches()) return null;
        try { return Long.parseLong(matcher.group(1)); } catch (NumberFormatException ignored) { return null; }
    }
    private static QuoteResponse response(QuoteEntity quote) {
        Long convertedId = quote.getConvertedServiceId();
        return new QuoteResponse(quote.getId(), "C-" + String.format(Locale.ROOT, "%05d", quote.getId()), quote.getClient().getId(),
                quote.getClient().getName(), quote.getSource(), quote.getServiceType(), quote.getTripType(), quote.getStartsAt(), quote.getEndsAt(),
                quote.getOrigin(), quote.getDestination(), quote.getIntermediateStops(), quote.getPassengerCount(), quote.getLuggageCount(),
                quote.getRequestedUnitType(), quote.getQuotedAmount(), quote.getCurrency(), quote.getCommercialTerms(), quote.getValidUntil(),
                quote.getStatus(), quote.getInternalObservations(), convertedId, convertedId == null ? null : "S-" + String.format(Locale.ROOT, "%05d", convertedId),
                quote.getCreatedAt(), quote.getUpdatedAt(), quote.getCreatedByName(), quote.getUpdatedByName(),
                quote.getTrips().stream().map(trip -> new QuoteTripResponse(trip.getOrder(), trip.getStartsAt(), trip.getEndsAt(), trip.getOrigin(), trip.getDestination())).toList());
    }
    private static String number(Long id) { return "C-" + String.format(Locale.ROOT, "%05d", id); }
    private record Fields(String serviceType, String origin, String destination, String intermediateStops,
                          String requestedUnitType, String currency, String commercialTerms, String internalObservations) {}
}
