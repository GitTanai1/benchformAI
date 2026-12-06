package com.guilherme.entrevistaia.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

// Implementação de TeamInviteMailer sobre o EmailSender. Diferente da
// recuperação de senha, sem envio configurado o link NÃO vai pro log: quem
// convidou já recebe o link na tela pra copiar, e não há motivo pra espalhar um
// token de acesso à empresa nos logs do servidor.
@Component
public class EmailTeamInviteMailer implements TeamInviteMailer {

    private static final Logger log = LoggerFactory.getLogger(EmailTeamInviteMailer.class);
    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd /MM/yyyy 'at' HH:mm");
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final EmailSender emailSender;

    public EmailTeamInviteMailer(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Override
    public boolean sendTeamInvite(String destinatario, String nomeEmpresa, String nomeConvidante,
                                  String linkConvite, OffsetDateTime expiraEm) {
        if (!emailSender.configurado()) {
            log.info("[TEAM_INVITE_MAIL_DISABLED] Email não configurado (defina BREVO_API_KEY ou MAIL_HOST); "
                + "invitation to {} gets only the link copied on the screen", destinatario);
            return false;
        }

        return emailSender.enviar("TEAM_INVITE", destinatario,
            "Invitation to team " + nomeEmpresa + " - Entrevix",
            "Hello,\n\n"
            + (nomeConvidante != null && !nomeConvidante.isBlank() ? nomeConvidante : "An administrator")
            + " invited you to the company recruiter team " + nomeEmpresa
            + " in BenchForm AI.\n\n"
            + "To accept, open the link below and create your account:\n\n"
            + linkConvite + "\n\n"
            + "The invitation is worth until " + DATA.format(expiraEm.atZoneSameInstant(FUSO)) + ".\n"
            + "If you did not expect this invitation, just ignore this email.\n");
    }
}
