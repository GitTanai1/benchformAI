package com.guilherme.entrevistaia.mail;

import com.guilherme.entrevistaia.entity.MetaTreino;
import com.guilherme.entrevistaia.service.Lembrete;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmailLembreteMailerTest {

    private final EmailSender sender = mock(EmailSender.class);
    private final EmailLembreteMailer mailer = new EmailLembreteMailer(sender, "https://entrevix.com.br/");

    private static MetaTreino meta() {
        MetaTreino m = new MetaTreino();
        m.setTitulo("Entrevista na Acme");
        m.setDataAlvo(LocalDate.of(2026, 12, 12));
        m.setTreinosAlvo(5);
        return m;
    }

    @Test
    void ritmo_assuntoETextoComLinkEComoDesligar() {
        Lembrete l = new Lembrete(Lembrete.Tipo.RITMO, meta(), 2, 4, 0);
        when(sender.enviar(eq("LEMBRETE_RITMO"), eq("ana@x.com"), org.mockito.ArgumentMatchers.anyString(),
            org.mockito.ArgumentMatchers.anyString())).thenReturn(true);

        assertThat(mailer.enviar("ana@x.com", "Ana", l)).isTrue();

        assertThat(EmailLembreteMailer.assunto(l)).isEqualTo("Entrevista na Acme: 3 practice sessions left in 4 days");
        String texto = mailer.texto("Ana", l);
        assertThat(texto).startsWith("Hello Ana,")
            .contains("2 of 5 practice sessions completed", "4 days left", "https://entrevix.com.br\n",
                "turn off \"Receive email reminders\"");
        verify(sender).enviar(eq("LEMBRETE_RITMO"), eq("ana@x.com"), eq(EmailLembreteMailer.assunto(l)), eq(texto));
    }

    @Test
    void vesperaESequencia() {
        assertThat(EmailLembreteMailer.assunto(new Lembrete(Lembrete.Tipo.VESPERA, meta(), 5, 1, 0)))
            .isEqualTo("Your goal is tomorrow: Entrevista na Acme");
        assertThat(mailer.texto(null, new Lembrete(Lembrete.Tipo.VESPERA, meta(), 5, 1, 0)))
            .startsWith("Hello,").contains("is tomorrow (12/12)", "Goal reached");
        assertThat(EmailLembreteMailer.assunto(new Lembrete(Lembrete.Tipo.SEQUENCIA, meta(), 1, 2, 3)))
            .isEqualTo("Your 3-day practice streak ends today");
    }
}
