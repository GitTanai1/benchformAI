package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiResumeAnalyzer;
import com.guilherme.entrevistaia.ai.AiResumeResult;
import com.guilherme.entrevistaia.entity.NivelPercebido;
import org.springframework.stereotype.Component;

// Implementação concreta de AiResumeAnalyzer usando a OpenAI. Chamada uma
// única vez por entrevista, logo depois do upload do PDF (ver
// InterviewService.analyzeResume) — o resultado fica salvo e é reaproveitado
// tanto pela geração de perguntas (ver OpenAiQuestionGenerator) quanto pelo
// relatório final (ver OpenAiReportGenerator), sem gastar outra chamada de IA.
@Component
public class OpenAiResumeAnalyzer implements AiResumeAnalyzer {

    private static final String SYSTEM_PROMPT = """
        You're an experienced technical recruiter reading a candidate's resume before a
        technical interview. You get the text extracted from the curriculum (PDF) and the stack /n that can be used in the
        candidate DECLAROUS by signing up for the interview. Critically evaluate what the curriculum
        supports: experience time, concrete projects, technical depth demonstrated — not
        accept loose keywords as a domain proof. Be direct about inconsistencies (e.g.:
        junior curriculum but candidate enrolled as senior).

        If a VAGA DESCRIPTION is informed in the context, also assess the adherence of the curriculum
        to this specific vacancy: cross the requirements of the vacancy (technologies, years of experience,
        responsibilities) with what the curriculum actually supports, and give a percentage of adherence
        (0 to 100) on the basis of how much of the job the curriculum covers — does not inflate the
        percentage by keywords hitting alone. If there is NO description of vacancy in context,
        return adhere_vaga_percent as null and the /gaps binding lists of the empty slot.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nivel_percebido": "JUNIOR | PLENO | SENIOR",
          "resumo": "objective reading of the curriculum in relation to the declared /n stack",
          "pontos_fortes": ["..."],
          "gaps": ["claims the résumé does not support or leaves unclear"],
          "aderencia_vaga_percentual": 0,
          "pontos_aderencia_vaga": ["requisitos da vaga que o currículo sustenta bem"],
          "gaps_vaga": ["job requirements the résumé does not adequately address"]
        }
        """;

    private final OpenAiClient client;

    public OpenAiResumeAnalyzer(OpenAiClient client) {
        this.client = client;
    }

    @Override
    public AiResumeResult analyze(String curriculoTexto, String stack, String nivel, String descricaoVaga) {
        String userPrompt = buildUserPrompt(curriculoTexto, stack, nivel, descricaoVaga);
        String contexto = "analise_curriculo stack=" + stack + " nivel=" + nivel;

        JsonNode json = client.requestJson(SYSTEM_PROMPT, userPrompt, contexto);

        NivelPercebido nivelPercebido = AiJsonSupport.parseEnum(
            NivelPercebido.class, "nivel_percebido", json.path("nivel_percebido").asText(null));

        // Diferente de "nota" (sempre obrigatória, 0-10), esse percentual é
        // opcional — a IA devolve null quando não há vaga pra comparar, então
        // não dá pra usar AiJsonSupport.parseNota aqui (que exige um inteiro).
        JsonNode percentualNode = json.path("aderencia_vaga_percentual");
        Integer aderenciaVagaPercentual = percentualNode.isInt() ? percentualNode.asInt() : null;

        return new AiResumeResult(
            nivelPercebido,
            json.path("resumo").asText(null),
            AiJsonSupport.toStringList(json.path("pontos_fortes")),
            AiJsonSupport.toStringList(json.path("gaps")),
            aderenciaVagaPercentual,
            AiJsonSupport.toStringList(json.path("pontos_aderencia_vaga")),
            AiJsonSupport.toStringList(json.path("gaps_vaga"))
        );
    }

    private String buildUserPrompt(String curriculoTexto, String stack, String nivel, String descricaoVaga) {
        StringBuilder sb = new StringBuilder();
        sb.append("Stack declarada: ").append(stack).append("\n");
        sb.append("Level declared: ").append(nivel).append("\n");

        if (descricaoVaga != null && !descricaoVaga.isBlank()) {
            sb.append("\nvacancy description:\n").append(descricaoVaga).append("\n");
        }

        sb.append("\nCurriculum Text:\n").append(curriculoTexto);
        return sb.toString();
    }
}
