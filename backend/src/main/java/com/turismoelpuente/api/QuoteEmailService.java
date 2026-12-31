package com.turismoelpuente.api;

import com.turismoelpuente.quote.QuoteEntity;
import com.turismoelpuente.quote.QuoteRepository;
import jakarta.mail.internet.MimeMessage;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuoteEmailService {
    private final QuoteRepository quotes;
    private final JavaMailSender mailSender;
    private final String host;
    private final String from;

    public QuoteEmailService(QuoteRepository quotes, JavaMailSender mailSender,
                             @Value("${spring.mail.host:}") String host,
                             @Value("${app.mail.from:}") String from) {
        this.quotes = quotes;
        this.mailSender = mailSender;
        this.host = host;
        this.from = from;
    }

    @Transactional(readOnly = true)
    public String send(long quoteId, String pdfBase64) {
        QuoteEntity quote = quotes.findById(quoteId)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Cotización no encontrada"));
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
                    + "Te enviamos adjunta la cotización " + number + " para el servicio solicitado.\n"
                    + "Salida: " + quote.getStartsAt().toString().replace('T', ' ') + "\n"
                    + "Recorrido: " + quote.getOrigin() + " → " + quote.getDestination() + "\n\n"
                    + "Quedamos a disposición por cualquier consulta.\n\n"
                    + "Turismo El Puente S. A.", false);
            helper.addAttachment("Cotizacion-" + number + ".pdf", () -> new java.io.ByteArrayInputStream(pdf), "application/pdf");
            mailSender.send(message);
            return recipient;
        } catch (MailException | jakarta.mail.MessagingException | java.io.UnsupportedEncodingException exception) {
            throw new IllegalStateException("No se pudo enviar el email. Revisá la configuración SMTP y volvé a intentar.", exception);
        }
    }
}
