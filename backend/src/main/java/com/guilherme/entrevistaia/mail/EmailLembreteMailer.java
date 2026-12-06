package com.guilherme.entrevistaia.mail;

import com.guilherme.entrevistaia.entity.MetaTreino;
import com.guilherme.entrevistaia.service.Lembrete;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;

// Textos dos lembretes da meta e da sequência, sobre o EmailSender (Brevo, SMTP
// ou nenhum). Todo email diz como desligar os lembretes.
@Component
public class EmailLembreteMailer implements LembreteMailer {

    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd/MM");

    private final EmailSender emailSender;
    private final String frontendBaseUrl;

    public EmailLembreteMailer(EmailSender emailSender, @Value("${app.frontend-base-url}") String frontendBaseUrl) {
        this.emailSender = emailSender;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
    }

    @Override
    public boolean disponivel() {
        return emailSender.configurado();
    }

    @Override
    public boolean enviar(String destinatario, String nome, Lembrete l) {
        return emailSender.enviar("LEMBRETE_" + l.tipo(), destinatario, assunto(l), texto(nome, l));
    }

    static String assunto(Lembrete l) {
        MetaTreino meta = l.meta();
        return switch (l.tipo()) {
            case VESPERA -> "Your goal is tomorrow: " + meta.getTitulo();
            case SEQUENCIA -> "Your " + l.sequencia() + "-day practice streak ends today";
            case RITMO -> meta.getTitulo() + ": " + faltam(l) + " left in " + l.diasRestantes() + " days";
        };
    }

    String texto(String nome, Lembrete l) {
        MetaTreino meta = l.meta();
        String progresso = l.feitos() + " of " + meta.getTreinosAlvo() + " practice sessions completed";
        String corpo = switch (l.tipo()) {
            case VESPERA -> "Your goal \"" + meta.getTitulo() + "\" is tomorrow (" + DATA.format(meta.getDataAlvo()) + "). "
                + "Progress: " + progresso + ".\n\n"
                + (l.feitos() >= meta.getTreinosAlvo()
                    ? "Goal reached. You can do one more practice session to warm up.\n"
                    : "There's still time for a practice session today:\n" + frontendBaseUrl + "\n");
            case SEQUENCIA -> "You trained " + l.sequencia() + " days in a row and you haven't trained today. "
                + "Complete a practice session by the end of the day to keep your streak.\n\n"
                + frontendBaseUrl + "\n";
            case RITMO -> "For the goal \"" + meta.getTitulo() + "\" (" + DATA.format(meta.getDataAlvo()) + "), "
                + "Progress: " + progresso + ", with " + l.diasRestantes() + " days left. "
                + "A practice session today helps to get back on track.\n\n"
                + frontendBaseUrl + "\n";
        };
        return "Hello" + (nome != null && !nome.isBlank() ? " " + nome : "") + ",\n\n"
            + corpo + "\n"
            + "You are receiving this email because goal reminders are enabled. To stop them, "
            + "open BenchForm AI, edit your goal, and turn off \"Receive email reminders\".\n";
    }

    private static String faltam(Lembrete l) {
        int n = Math.max(0, l.meta().getTreinosAlvo() - l.feitos());
        return n == 1 ? "1 practice session" : n + " practice sessions";
    }
}
