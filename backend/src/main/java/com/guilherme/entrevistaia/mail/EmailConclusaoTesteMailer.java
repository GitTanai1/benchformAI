package com.guilherme.entrevistaia.mail;

import org.springframework.stereotype.Component;

// Textos dos avisos "candidato terminou" e "candidato desistiu", sobre o EmailSender.
@Component
public class EmailConclusaoTesteMailer implements ConclusaoTesteMailer {

    private static final String RODAPE = "You are receiving this email because you created the assessment. Open it in "
        + "BenchForm AI and turn off \"Email me when a candidate finishes or withdraws\".\n";

    private final EmailSender emailSender;

    public EmailConclusaoTesteMailer(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Override
    public boolean enviar(String destinatario, String nomeRecrutador, String nomeCandidato, String tituloTeste,
                          Integer notaGeral, String recomendacao, String link) {
        if (!emailSender.configurado()) return false;
        return emailSender.enviar("CONCLUSAO_TESTE", destinatario, assunto(nomeCandidato, tituloTeste),
            texto(nomeRecrutador, nomeCandidato, tituloTeste, notaGeral, recomendacao, link));
    }

    @Override
    public boolean enviarDesistencia(String destinatario, String nomeRecrutador, String nomeCandidato, String tituloTeste,
                                     int respondidas, int total, String link) {
        if (!emailSender.configurado()) return false;
        return emailSender.enviar("DESISTENCIA_TESTE", destinatario, assuntoDesistencia(nomeCandidato, tituloTeste),
            textoDesistencia(nomeRecrutador, nomeCandidato, tituloTeste, respondidas, total, link));
    }

    static String assunto(String nomeCandidato, String tituloTeste) {
        return nomeCandidato + " completed the assessment \"" + tituloTeste + "\"";
    }

    static String texto(String nomeRecrutador, String nomeCandidato, String tituloTeste,
                        Integer notaGeral, String recomendacao, String link) {
        String resultado = notaGeral != null
            ? "Overall score: " + notaGeral + "/10" + (recomendacao != null ? " · AI recommendation: " + recomendacao : "") + ".\n"
            : "The report is being prepared. Check the results page for updates.\n";
        return saudacao(nomeRecrutador)
            + nomeCandidato + " completed the assessment \"" + tituloTeste + "\".\n"
            + resultado + "\n"
            + "See full result:\n" + link + "\n\n"
            + "The recommendation is an AI suggestion to support the decision, not an automatic decision.\n\n"
            + RODAPE;
    }

    static String assuntoDesistencia(String nomeCandidato, String tituloTeste) {
        return nomeCandidato + " withdrew from the assessment \"" + tituloTeste + "\"";
    }

    static String textoDesistencia(String nomeRecrutador, String nomeCandidato, String tituloTeste,
                                   int respondidas, int total, String link) {
        return saudacao(nomeRecrutador)
            + nomeCandidato + " left the assessment \"" + tituloTeste + "\" before finishing, with "
            + respondidas + " of " + total + " questions answered. Assessments cannot be "
            + "resumed after withdrawal. You can review the submitted answers here:\n"
            + link + "\n\n"
            + RODAPE;
    }

    private static String saudacao(String nomeRecrutador) {
        return "Hello" + (nomeRecrutador != null && !nomeRecrutador.isBlank() ? " " + nomeRecrutador : "") + ",\n\n";
    }
}
