package com.turismoelpuente.api;

import com.turismoelpuente.quote.QuoteStatus;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import static com.turismoelpuente.api.QuoteDtos.*;

@RestController
@RequestMapping("/api/quotes")
@PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR')")
public class QuoteController {
    private final QuoteService quotes;
    private final QuoteEmailService quoteEmails;

    public QuoteController(QuoteService quotes, QuoteEmailService quoteEmails) { this.quotes = quotes; this.quoteEmails = quoteEmails; }

    @GetMapping
    public List<QuoteResponse> list(@RequestParam(required = false) String search,
                                    @RequestParam(required = false) QuoteStatus status, Authentication authentication) {
        return quotes.list(search, status, authentication.getName());
    }

    @PostMapping
    public ResponseEntity<QuoteResponse> create(@Valid @RequestBody QuoteRequest request, Authentication authentication) {
        QuoteResponse created = quotes.create(request, authentication.getName());
        return ResponseEntity.created(URI.create("/api/quotes/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public QuoteResponse update(@PathVariable long id, @Valid @RequestBody QuoteRequest request, Authentication authentication) {
        return quotes.update(id, request, authentication.getName());
    }

    @PostMapping("/{id}/email")
    public QuoteEmailResponse sendEmail(@PathVariable long id, @Valid @RequestBody QuoteEmailRequest request, Authentication authentication) {
        String recipient = quoteEmails.send(id, request.pdfBase64(), authentication.getName());
        return new QuoteEmailResponse("Cotización enviada por email.", recipient);
    }

    @PostMapping("/{id}/convert")
    public QuoteResponse convert(@PathVariable long id, Authentication authentication) {
        return quotes.convertToService(id, authentication.getName());
    }
}
