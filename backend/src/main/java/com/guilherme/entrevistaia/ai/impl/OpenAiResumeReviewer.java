package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiResumeReviewer;
import com.guilherme.entrevistaia.ai.AiResumeReviewResult;
import com.guilherme.entrevistaia.entity.VeredictoCurriculo;
import org.springframework.stereotype.Component;

// Implementação concreta de AiResumeReviewer usando a OpenAI (via OpenAiClient,
// mesma Chat Completions API com response_format json_object que o resto da
// app usa). Chamada uma vez por envio de currículo em POST /resume-reviews —
// o resultado é salvo em ResumeReview e nunca mais recalculado.
@Component
public class OpenAiResumeReviewer implements AiResumeReviewer {

    private static final String SYSTEM_PROMPT = """
        You're a senior technical recruiter reviewing a tech candidate's resume.
        There is no vacancy or context interview: evaluate the curriculum BY YOU ONLY, looking at the
        quality of the document as an application piece. Criteria to be considered: clarity and
        structure, use of quantified results (numbers, impact) instead of only list
        tasks, action verbs, consistency and absence of holes in dates, concision
        (size compatible with experience), technologies and scope described in a way
        concrete, spelling and formatting, and important information that is missing
        (contact, professional summary, training) Be direct and critical, but constructive.

        The note (0 to 10) reflects the overall quality of the curriculum
        with the note: RUIM (0-4), REGULAR (5-6), GOOD (7-8), EXCELLENT (9-10).

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nota": 0,
          "veredito": "RUIM | REGULAR | BOM | EXCELENTE",
          "resumo": "objective reading of the curriculum in 2-4 sentences",
          "pontos_fortes": ["existing strengths of the résumé"],
          "melhorias": ["one concrete, actionable improvement per entry"]
        }
        """;

    private final OpenAiClient client;

    public OpenAiResumeReviewer(OpenAiClient client) {
        this.client = client;
    }

    @Override
    public AiResumeReviewResult review(String curriculoTexto) {
        String userPrompt = "Curriculum text:\n" + curriculoTexto;
        String contexto = "analise_curriculo_avulsa chars=" + curriculoTexto.length();

        JsonNode json = client.requestJson(SYSTEM_PROMPT, userPrompt, contexto);

        int nota = AiJsonSupport.parseNota("nota", json.path("nota"));
        VeredictoCurriculo veredito = AiJsonSupport.parseEnum(
            VeredictoCurriculo.class, "veredito", json.path("veredito").asText(null));

        return new AiResumeReviewResult(
            nota,
            veredito,
            json.path("resumo").asText(null),
            AiJsonSupport.toStringList(json.path("pontos_fortes")),
            AiJsonSupport.toStringList(json.path("melhorias"))
        );
    }
}
