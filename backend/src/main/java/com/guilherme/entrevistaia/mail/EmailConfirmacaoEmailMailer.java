package com.guilherme.entrevistaia.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Texto do email "confirme seu email", sobre o EmailSender. Sem canal de email
// configurado, o link vai para o log (dev/demo), como na recuperação de senha.
@Component
public class EmailConfirmacaoEmailMailer implements ConfirmacaoEmailMailer {

    private static final Logger log = LoggerFactory.getLogger(EmailConfirmacaoEmailMailer.class);

    private final EmailSender emailSender;

    public EmailConfirmacaoEmailMailer(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Override
    public void enviar(String destinatario, String nome, String linkConfirmacao) {
        if (!emailSender.configurado()) {
            log.warn("[EMAIL_CONFIRMATION_MAIL_DISABLED] Email não configurado (defina BREVO_API_KEY ou MAIL_HOST). "
                + "Confirmation link to {}: {}", destinatario, linkConfirmacao);
            return;
        }
        emailSender.enviar("EMAIL_CONFIRMATION", destinatario, "Confirm your email - BenchForm AI",
            texto(nome, linkConfirmacao));
    }

    static String texto(String nome, String link) {
        return "Hello" + (nome != null && !nome.isBlank() ? " " + nome : "") + ",\n\n"
            + "Just confirm your email to use the full BenchForm AI. Open the link below:\n\n"
            + link + "\n\n"
            + "If the link expires, sign in and select \"Resend email\" in the banner.\n\n"
            + "If you did not create an account in BenchForm AI, just ignore this email.\n";
    }
}
