package com.guilherme.entrevistaia.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

// Implementação de AssessmentInviteMailer sobre o EmailSender — mesmo esquema
// do EmailTeamInviteMailer: sem envio configurado não envia, e o link não vai
// pro log (o recrutador já recebe o link na tela pra copiar).
@Component
public class EmailAssessmentInviteMailer implements AssessmentInviteMailer {

    private static final Logger log = LoggerFactory.getLogger(EmailAssessmentInviteMailer.class);
    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final EmailSender emailSender;

    public EmailAssessmentInviteMailer(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Override
    public boolean sendAssessmentInvite(String destinatario, String nomeEmpresa, String tituloTeste,
                                        String linkConvite, OffsetDateTime expiraEm) {
        if (!emailSender.configurado()) {
            log.info("[ASSESSMENT_INVITE_MAIL_DISABLED] Email não configurado (defina BREVO_API_KEY ou MAIL_HOST); "
                + "invitation to {} gets only the link copied on the screen", destinatario);
            return false;
        }

        return emailSender.enviar("ASSESSMENT_INVITE", destinatario,
            nomeEmpresa + " invited you to an assessment - BenchForm AI",
            "Hello,\n\n"
            + "The company " + nomeEmpresa + " invited you to take the assessment \""
            + tituloTeste + "\" in BenchForm AI.\n\n"
            + "To start, open the link below and log in (or create your account) with this email:\n\n"
            + linkConvite + "\n\n"
            + "The test can be done only once, until " + DATA.format(expiraEm.atZoneSameInstant(FUSO)) + ".\n"
            + "If you did not expect this invitation, just ignore this email.\n");
    }
}
