package com.turismoelpuente.api;

import com.turismoelpuente.quote.QuoteEntity;
import com.turismoelpuente.quote.QuoteRepository;
import jakarta.mail.internet.MimeMessage;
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
    private final String host;
    private final String from;

    public QuoteEmailService(QuoteRepository quotes, JavaMailSender mailSender, AuditLogService audit,
                             @Value("${spring.mail.host:}") String host,
                             @Value("${app.mail.from:}") String from) {
        this.quotes = quotes;
        this.mailSender = mailSender;
        this.audit = audit;
        this.host = host;
        this.from = from;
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
        if (host.isBlank() || from.isBlank()) {
            throw new IllegalStateException("Falta configurar el SMTP de envío en Railway.");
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
            mailSender.send(message);
            quote.markSent();
            audit.record(actorEmail, "EMAILED", "QUOTE", quoteId);
            return recipient;
        } catch (MailAuthenticationException exception) {
            logger.error("SMTP authentication failed while sending quote {}", quoteId, exception);
            throw new IllegalStateException("El servidor SMTP rechazó las credenciales configuradas.", exception);
        } catch (MailException | jakarta.mail.MessagingException | java.io.UnsupportedEncodingException exception) {
            logger.error("SMTP delivery failed while sending quote {}", quoteId, exception);
            throw new IllegalStateException("No se pudo enviar el email. Revisá la configuración SMTP y volvé a intentar.", exception);
        }
    }
}
