package com.guilherme.entrevistaia.mail;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class EmailConclusaoTesteMailerTest {

    @Test
    void textoComNotaLinkEComoDesligar() {
        assertThat(EmailConclusaoTesteMailer.assunto("Ana", "Back-end Java"))
            .isEqualTo("Ana completed the assessment \"Back-end Java\"");
        String texto = EmailConclusaoTesteMailer.texto("Rita", "Ana", "Back-end Java", 8, "Recommended", "https://x/link");
        assertThat(texto).startsWith("Hello Rita,")
            .contains("Overall score: 8/10 · AI recommendation: Recommended.", "https://x/link",
                "turn off \"Email me when a candidate finishes or withdraws\"");
    }

    @Test
    void desistencia_comQuantasRespondeuELink() {
        assertThat(EmailConclusaoTesteMailer.assuntoDesistencia("Ana", "Back-end Java"))
            .isEqualTo("Ana withdrew from the assessment \"Back-end Java\"");
        assertThat(EmailConclusaoTesteMailer.textoDesistencia("Rita", "Ana", "Back-end Java", 3, 8, "https://x/link"))
            .startsWith("Hello Rita,")
            .contains("left the assessment \"Back-end Java\" before finishing, with 3 of 8 questions answered",
                "https://x/link", "finishes or withdraws");
    }

    @Test
    void semNotaExplicaQueORelatorioEstaEmPreparo() {
        assertThat(EmailConclusaoTesteMailer.texto(null, "Ana", "T", null, null, "l"))
            .startsWith("Hello,").contains("The report is being prepared");
    }
}
