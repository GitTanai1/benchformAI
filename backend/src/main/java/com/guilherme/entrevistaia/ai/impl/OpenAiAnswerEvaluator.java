package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiAnswerEvaluator;
import com.guilherme.entrevistaia.ai.AiEvaluationResult;
import com.guilherme.entrevistaia.entity.AvaliacaoEtapaStar;
import com.guilherme.entrevistaia.entity.EtapaStar;
import com.guilherme.entrevistaia.entity.Interview;
import com.guilherme.entrevistaia.entity.NivelDominio;
import com.guilherme.entrevistaia.entity.Question;
import com.guilherme.entrevistaia.entity.StatusEtapaStar;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

// Implementação concreta de AiAnswerEvaluator usando a OpenAI. Há um prompt
// por tipo de entrevista: o técnico e o comportamental (método STAR, v1.4).
@Component
public class OpenAiAnswerEvaluator implements AiAnswerEvaluator {

    private static final String SYSTEM_PROMPT = """
        You are a senior technical interviewer. Evaluate the candidate's answer for technical
        accuracy, depth, and clarity. Give an integer score from 0 to 10. List specific strengths
        and gaps, and classify proficiency for this topic. Provide an independent example of a strong
        answer to the same question, not a rewrite of the candidate's answer.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nota": 0,
          "resumo": "objective summary of the evaluation",
          "pontos_fortes": ["..."],
          "gaps": ["..."],
          "nivel_dominio": "SEM_CONHECIMENTO | BASICO | INTERMEDIARIO | AVANCADO",
          "resposta_modelo": "example of a strong answer to this question"
        }
        """;

    static final String SYSTEM_PROMPT_COMPORTAMENTAL = """
        Evaluate a behavioral interview answer with Situation, Task, Action, and Result (STAR).
        Situation is the context. Task is the candidate's objective or responsibility. Action is
        what the candidate personally did and why. Result is what happened, ideally with
        measurable effects or lessons learned.

        For each step, give CLARA if specific and clear, FRACA if vague or superficial, or AUSENTE
        if absent. Include one short comment. A hypothetical answer lacks a real Situation and
        Result. Action is FRACA if the candidate describes only what “we” did without explaining
        their own contribution. Score from 0 to 10 as an integer. Consider the STAR structure,
        how well the answer addresses the question, and proficiency at the stated role and level.
        List strengths and gaps, then give a plausible model STAR answer with a different story.
        Do not reuse the candidate's situation or invent details about their life.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nota": 0,
          "resumo": "objective summary of the evaluation",
          "pontos_fortes": ["..."],
          "gaps": ["..."],
          "nivel_dominio": "SEM_CONHECIMENTO | BASICO | INTERMEDIARIO | AVANCADO",
          "star": {
            "situacao": { "status": "CLARA | FRACA | AUSENTE", "comentario": "..." },
            "tarefa": { "status": "CLARA | FRACA | AUSENTE", "comentario": "..." },
            "acao": { "status": "CLARA | FRACA | AUSENTE", "comentario": "..." },
            "resultado": { "status": "CLARA | FRACA | AUSENTE", "comentario": "..." }
          },
          "resposta_modelo": "strong response example in STAR"
        }
        """;

    private final OpenAiClient client;

    public OpenAiAnswerEvaluator(OpenAiClient client) {
        this.client = client;
    }

    @Override
    public AiEvaluationResult evaluate(Question question, String respostaTexto) {
        boolean comportamental = question.getInterview().comportamental();
        String userPrompt = buildUserPrompt(question, respostaTexto);
        String contexto = "avaliacao_resposta questionId=" + question.getId()
            + (comportamental ? " tipo=COMPORTAMENTAL" : "");

        JsonNode json = client.requestJson(
            comportamental ? SYSTEM_PROMPT_COMPORTAMENTAL : SYSTEM_PROMPT, userPrompt, contexto);

        // Diferente da pergunta (que olha o histórico inteiro), aqui avaliamos
        // SÓ esta pergunta+resposta — por isso o prompt não recebe o histórico
        // de outras perguntas, só o tópico/dificuldade desta e a resposta dada.
        int nota = AiJsonSupport.parseNota("nota", json.path("nota"));
        NivelDominio nivelDominio = AiJsonSupport.parseEnum(
            NivelDominio.class, "nivel_dominio", json.path("nivel_dominio").asText(null));

        return new AiEvaluationResult(
            nota,
            json.path("resumo").asText(null),
            AiJsonSupport.toStringList(json.path("pontos_fortes")),
            AiJsonSupport.toStringList(json.path("gaps")),
            nivelDominio,
            json.path("resposta_modelo").asText(null),
            comportamental ? parseStar(json.path("star")) : List.of()
        );
    }

    // As 4 etapas são obrigatórias: faltando uma, o schema é inválido (o
    // front sempre mostra as quatro, e "não apareceu" já é o status AUSENTE).
    static List<AvaliacaoEtapaStar> parseStar(JsonNode star) {
        List<AvaliacaoEtapaStar> etapas = new ArrayList<>();
        for (EtapaStar etapa : EtapaStar.values()) {
            String chave = etapa.name().toLowerCase(Locale.ROOT);
            JsonNode node = star.path(chave);
            StatusEtapaStar status = AiJsonSupport.parseEnum(
                StatusEtapaStar.class, "star." + chave + ".status", node.path("status").asText(null));
            String comentario = node.path("comentario").asText(null);
            etapas.add(new AvaliacaoEtapaStar(etapa, status,
                comentario == null || comentario.isBlank() ? null : comentario.trim()));
        }
        return etapas;
    }

    private String buildUserPrompt(Question question, String respostaTexto) {
        Interview interview = question.getInterview();
        String rotuloStack = interview.comportamental() ? "Position or area: " : "Stack: ";
        String rotuloTopico = interview.comportamental() ? "Competency: " : "Tópico: ";
        return rotuloStack + interview.getStack() + "\n" +
            "Candidate level: " + interview.getNivel() + "\n" +
            rotuloTopico + question.getTopico() + "\n" +
            "Difficulty with the question: " + question.getDificuldade() + "\n\n" +
            "Question: " + question.getPergunta() + "\n\n" +
            "Applicant's response: " + respostaTexto;
    }
}
