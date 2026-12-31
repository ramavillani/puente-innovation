package com.turismoelpuente.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.turismoelpuente.quote.QuoteEntity;
import com.turismoelpuente.quote.QuoteRepository;
import jakarta.mail.internet.MimeMessage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuoteEmailService {
    private static final Logger logger = LoggerFactory.getLogger(QuoteEmailService.class);
    private final QuoteRepository quotes;
    private final JavaMailSender mailSender;
    private final AuditLogService audit;
    private final ObjectMapper objectMapper;
    private final String host;
    private final String from;
    private final String gmailClientId;
    private final String gmailClientSecret;
    private final String gmailRefreshToken;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();

    public QuoteEmailService(QuoteRepository quotes, JavaMailSender mailSender, AuditLogService audit, ObjectMapper objectMapper,
                             @Value("${spring.mail.host:}") String host,
                             @Value("${app.mail.from:}") String from,
                             @Value("${app.mail.gmail.client-id:}") String gmailClientId,
                             @Value("${app.mail.gmail.client-secret:}") String gmailClientSecret,
                             @Value("${app.mail.gmail.refresh-token:}") String gmailRefreshToken) {
        this.quotes = quotes;
        this.mailSender = mailSender;
        this.audit = audit;
        this.objectMapper = objectMapper;
        this.host = host;
        this.from = from;
        this.gmailClientId = gmailClientId;
        this.gmailClientSecret = gmailClientSecret;
        this.gmailRefreshToken = gmailRefreshToken;
    }

    @Transactional
    public String send(long quoteId, String pdfBase64, String actorEmail) {
        QuoteEntity quote = quotes.findById(quoteId)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Cotización no encontrada"));
        if (quote.getStatus() == com.turismoelpuente.quote.QuoteStatus.ACEPTADA
                || quote.getStatus() == com.turismoelpuente.quote.QuoteStatus.RECHAZADA
                || quote.getStatus() == com.turismoelpuente.quote.QuoteStatus.VENCIDA) {
            throw new IllegalArgumentException("No se puede reenviar una cotización aceptada, rechazada o vencida.");
        }
        if (quote.getQuotedAmount() == null) {
            throw new IllegalArgumentException("Cargá el importe de la cotización antes de enviarla.");
        }
        String recipient = quote.getClient().getEmail();
        if (recipient == null || recipient.isBlank()) {
            throw new IllegalArgumentException("El cliente no tiene un email cargado. Agregalo en Clientes antes de enviar.");
        }
        boolean anyGmailOAuthValue = !gmailClientId.isBlank() || !gmailClientSecret.isBlank() || !gmailRefreshToken.isBlank();
        boolean gmailConfigured = !gmailClientId.isBlank() && !gmailClientSecret.isBlank() && !gmailRefreshToken.isBlank();
        if (from.isBlank()) {
            throw new IllegalStateException("Falta configurar MAIL_FROM.");
        }
        if (anyGmailOAuthValue && !gmailConfigured) {
            throw new IllegalStateException("Falta completar la configuración OAuth de Gmail en Railway.");
        }
        if (!gmailConfigured && host.isBlank()) {
            throw new IllegalStateException("Falta configurar un proveedor de correo en Railway.");
        }
        final byte[] pdf;
        try {
            pdf = Base64.getDecoder().decode(pdfBase64);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("No se pudo preparar el PDF de la cotización.");
        }
        if (pdf.length == 0 || pdf.length > 2_000_000) {
            throw new IllegalArgumentException("El PDF de la cotización está vacío o supera el tamaño permitido.");
        }

        String number = "C-" + String.format(java.util.Locale.ROOT, "%05d", quote.getId());
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from, "Turismo El Puente S. A.");
            helper.setTo(recipient);
            helper.setSubject("Cotización " + number + " · Turismo El Puente");
            helper.setText("Hola " + quote.getClient().getName() + ",\n\n"
                    + "Te enviamos adjunta la cotización " + number + ", que incluye " + quote.getTrips().size() + " viaje(s).\n"
                    + "Las fechas, horarios y recorridos están detallados en el PDF adjunto.\n\n"
                    + "Quedamos a disposición por cualquier consulta.\n\n"
                    + "Turismo El Puente S. A.", false);
            helper.addAttachment("Cotizacion-" + number + ".pdf", () -> new java.io.ByteArrayInputStream(pdf), "application/pdf");
            if (gmailConfigured) sendWithGmailApi(message, quoteId);
            else mailSender.send(message);
            quote.markSent();
            audit.record(actorEmail, "EMAILED", "QUOTE", quoteId);
            return recipient;
        } catch (MailAuthenticationException exception) {
            logger.error("SMTP authentication failed while sending quote {}", quoteId, exception);
            throw new IllegalStateException("El servidor SMTP rechazó las credenciales configuradas.", exception);
        } catch (MailException | jakarta.mail.MessagingException | IOException exception) {
            logger.error("SMTP delivery failed while sending quote {}", quoteId, exception);
            throw new IllegalStateException("No se pudo enviar el email. Revisá la configuración SMTP y volvé a intentar.", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            logger.error("Email delivery was interrupted while sending quote {}", quoteId, exception);
            throw new IllegalStateException("Se interrumpió el envío del email. Volvé a intentarlo.", exception);
        }
    }

    private void sendWithGmailApi(MimeMessage message, long quoteId) throws IOException, InterruptedException, jakarta.mail.MessagingException {
        String form = "client_id=" + formValue(gmailClientId)
                + "&client_secret=" + formValue(gmailClientSecret)
                + "&refresh_token=" + formValue(gmailRefreshToken)
                + "&grant_type=refresh_token";
        HttpRequest tokenRequest = HttpRequest.newBuilder(URI.create("https://oauth2.googleapis.com/token"))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> tokenResponse = httpClient.send(tokenRequest, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (tokenResponse.statusCode() < 200 || tokenResponse.statusCode() >= 300) {
            logger.error("Gmail OAuth token request failed with HTTP {} while sending quote {}", tokenResponse.statusCode(), quoteId);
            throw new IllegalStateException("Gmail no autorizó el envío. Revisá las credenciales OAuth configuradas en Railway.");
        }
        JsonNode tokenJson = objectMapper.readTree(tokenResponse.body());
        String accessToken = tokenJson.path("access_token").asText("");
        if (accessToken.isBlank()) {
            logger.error("Gmail OAuth response had no access token while sending quote {}", quoteId);
            throw new IllegalStateException("Gmail no devolvió un token de acceso válido.");
        }

        message.saveChanges();
        ByteArrayOutputStream mimeBytes = new ByteArrayOutputStream();
        message.writeTo(mimeBytes);
        String rawMessage = Base64.getUrlEncoder().withoutPadding().encodeToString(mimeBytes.toByteArray());
        HttpRequest sendRequest = HttpRequest.newBuilder(URI.create("https://gmail.googleapis.com/gmail/v1/users/me/messages/send"))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json; charset=UTF-8")
                .POST(HttpRequest.BodyPublishers.ofString("{\"raw\":\"" + rawMessage + "\"}", StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> sendResponse = httpClient.send(sendRequest, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (sendResponse.statusCode() < 200 || sendResponse.statusCode() >= 300) {
            logger.error("Gmail API send failed with HTTP {} while sending quote {}", sendResponse.statusCode(), quoteId);
            throw new IllegalStateException("Gmail rechazó el envío (HTTP " + sendResponse.statusCode() + "). Revisá el acceso OAuth y Gmail API.");
        }
    }

    private static String formValue(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
