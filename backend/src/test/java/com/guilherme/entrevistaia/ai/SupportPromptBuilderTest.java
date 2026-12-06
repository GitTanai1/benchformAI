package com.guilherme.entrevistaia.ai;

import com.guilherme.entrevistaia.entity.TipoConta;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SupportPromptBuilderTest {

    private final SupportPromptBuilder builder = new SupportPromptBuilder();

    @Test
    void candidatoRecebeABaseComumEADoCandidato() {
        String prompt = builder.systemPrompt(TipoConta.CANDIDATO);

        assertThat(prompt).contains("Account type: candidate.");
        assertThat(prompt).contains("# Accounts and getting started");
        assertThat(prompt).contains("# Candidate guide");
        assertThat(prompt).doesNotContain("# Recruiter guide");
    }

    @Test
    void recrutadorRecebeABaseComumEADoRecrutador() {
        String prompt = builder.systemPrompt(TipoConta.RECRUTADOR);

        assertThat(prompt).contains("Account type: recruiter.");
        assertThat(prompt).contains("# Accounts and getting started");
        assertThat(prompt).contains("# Recruiter guide");
        assertThat(prompt).doesNotContain("# Candidate guide");
    }

    @Test
    void soOCandidatoOuveSugestaoDeTreino() {
        assertThat(builder.systemPrompt(TipoConta.CANDIDATO)).contains("direct candidates to their dashboard");
        assertThat(builder.systemPrompt(TipoConta.RECRUTADOR))
            .doesNotContain("direct candidates to their dashboard")
            .contains("Do not suggest practice interviews to recruiters");
    }

    @Test
    void regrasDizemQueOBotNaoVeDadosNemInventa() {
        String prompt = builder.systemPrompt(TipoConta.CANDIDATO);

        assertThat(prompt).contains("do NOT have access");
        assertThat(prompt).contains("Never invent");
    }
}
