package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiReportGenerator;
import com.guilherme.entrevistaia.ai.AiReportResult;
import com.guilherme.entrevistaia.ai.QuestionPromptBuilder;
import com.guilherme.entrevistaia.entity.Answer;
import com.guilherme.entrevistaia.entity.Interview;
import com.guilherme.entrevistaia.entity.NivelPercebido;
import com.guilherme.entrevistaia.entity.Question;
import com.guilherme.entrevistaia.entity.Recomendacao;
import com.guilherme.entrevistaia.entity.ResumeAnalysis;
import org.springframework.stereotype.Component;

// Implementação concreta de AiReportGenerator usando a OpenAI. Só é chamada
// UMA vez por entrevista, quando a entrevista já está FINALIZADA
// (ver InterviewService.getOrGenerateReport).
@Component
public class OpenAiReportGenerator implements AiReportGenerator {

    private static final String SYSTEM_PROMPT = """
        You're a senior technical interviewer writing the final report of an interview
        technique. You get the full history: all questions, answers and reviews
        individual. Consider the candidate's evolution throughout the interview (not just the average
        notes) — consistent improvement weighs in favour, performance drop in advanced topics
        weighs against. If there is a previous reading of the candidate's resume in the context, compare
        explicitly the level perceived there with the level effectively demonstrated in the interview, and
        highlight this comparison in the executive summary (corresponding, underestimated, or
        inflated in relation to real performance). Produce a consolidated, objective and actionable report.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nota_geral": 0,
          "resumo_executivo": "objective summary of overall performance",
          "pontos_fortes": ["..."],
          "pontos_fracos": ["..."],
          "sugestoes_estudo": ["..."],
          "nivel_percebido": "JUNIOR | PLENO | SENIOR",
          "recomendacao": "APROVADO | APROVADO_COM_RESSALVAS | NAO_APROVADO"
        }
        """;

    // Treino comportamental (v1.4): mesmo JSON, olhando competências e a
    // estrutura STAR das respostas em vez de domínio técnico.
    private static final String SYSTEM_PROMPT_COMPORTAMENTAL = """
        Write the final report for a behavioral interview using Situation, Task, Action, and Result
        (STAR). Review all questions, competencies, answers, and individual evaluations. Consider
        how performance developed over the interview, not just the average score. In the
        executive summary, identify the candidate's strongest competencies and the STAR step
        most often weak or missing, such as outcomes without evidence or actions described only
        as “we.” Give specific strengths, weaknesses, and practical suggestions for better examples.

        Estimate the candidate’s level from the maturity demonstrated in their examples. If a résumé
        analysis is available, compare its estimated level with what the candidate demonstrated.
        Keep the recommendation consistent with the overall score: below 5, use NAO_APROVADO;
        from 5 to 6, use at most APROVADO_COM_RESSALVAS; APROVADO requires at least 7.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "nota_geral": 0,
          "resumo_executivo": "objective summary of overall performance",
          "pontos_fortes": ["..."],
          "pontos_fracos": ["..."],
          "sugestoes_estudo": ["..."],
          "nivel_percebido": "JUNIOR | PLENO | SENIOR",
          "recomendacao": "APROVADO | APROVADO_COM_RESSALVAS | NAO_APROVADO"
        }
        """;

    private final OpenAiClient client;

    public OpenAiReportGenerator(OpenAiClient client) {
        this.client = client;
    }

    @Override
    public AiReportResult generate(Interview interview) {
        String userPrompt = buildUserPrompt(interview);
        String contexto = "geracao_relatorio interviewId=" + interview.getId();

        JsonNode json = client.requestJson(
            interview.comportamental() ? SYSTEM_PROMPT_COMPORTAMENTAL : SYSTEM_PROMPT, userPrompt, contexto);

        int notaGeral = AiJsonSupport.parseNota("nota_geral", json.path("nota_geral"));
        NivelPercebido nivelPercebido = AiJsonSupport.parseEnum(
            NivelPercebido.class, "nivel_percebido", json.path("nivel_percebido").asText(null));
        Recomendacao recomendacao = AiJsonSupport.parseEnum(
            Recomendacao.class, "recomendacao", json.path("recomendacao").asText(null));

        return new AiReportResult(
            notaGeral,
            json.path("resumo_executivo").asText(null),
            AiJsonSupport.toStringList(json.path("pontos_fortes")),
            AiJsonSupport.toStringList(json.path("pontos_fracos")),
            AiJsonSupport.toStringList(json.path("sugestoes_estudo")),
            nivelPercebido,
            recomendacao
        );
    }

    // Monta o histórico COMPLETO (todas as perguntas, respostas, notas e
    // avaliações) pra IA conseguir "olhar o filme inteiro" da entrevista, em
    // vez de só a média das notas — é isso que permite o prompt pedir pra
    // ponderar a EVOLUÇÃO do candidato (ver SYSTEM_PROMPT acima).
    private String buildUserPrompt(Interview interview) {
        StringBuilder sb = new StringBuilder();
        sb.append(interview.comportamental() ? "Position or area: " : "Stack: ").append(interview.getStack()).append("\n");
        sb.append("Candidate level: ").append(interview.getNivel()).append("\n");
        sb.append("Total questions: ").append(interview.getTotalPerguntas()).append("\n");

        ResumeAnalysis resume = interview.getResumeAnalysis();
        if (resume != null) {
            sb.append("\nPrior reading of the candidate's resume:\n");
            sb.append("Level perceived by the curriculum: ").append(resume.getNivelPercebidoCurriculo()).append("\n");
            sb.append("Resumo: ").append(resume.getResumo()).append("\n");
        } else {
            // Afirmação negativa explícita de propósito: sem esta linha, o modelo
            // às vezes alucina uma comparação com currículo no resumo executivo
            // (ex.: "a leitura do currículo sugere...") mesmo sem nenhum currículo
            // no contexto. Dar o "não existe" explícito elimina isso.
            sb.append("\nNo resumes were sent for this interview. ")
                .append("DO NOT mention or inference about curriculum in the report.\n");
        }

        sb.append("\nFull interview history:\n");

        for (Question q : interview.getQuestions()) {
            sb.append("Question ").append(q.getOrdem()).append(" [").append(q.getTopico())
                .append(" / ").append(q.getDificuldade()).append("]: ").append(q.getPergunta()).append("\n");
            Answer a = q.getAnswer();
            if (a != null) {
                sb.append("Resposta: ").append(a.getRespostaTexto()).append("\n");
                sb.append("Nota: ").append(a.getNota())
                    .append(" . Domain level: ").append(a.getNivelDominio())
                    .append(" | Resumo: ").append(a.getResumoAvaliacao()).append("\n");
                sb.append("Strong points: ").append(String.join(", ", a.getPontosFortes())).append("\n");
                sb.append("Gaps: ").append(String.join(", ", a.getGaps())).append("\n");
                if (!a.getStar().isEmpty()) {
                    sb.append("STAR: ").append(QuestionPromptBuilder.resumoStar(a.getStar())).append("\n");
                }
            }
            sb.append("\n");
        }

        return sb.toString();
    }
}
