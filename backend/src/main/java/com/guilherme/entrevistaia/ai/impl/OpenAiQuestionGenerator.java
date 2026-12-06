package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiQuestionGenerator;
import com.guilherme.entrevistaia.ai.AiQuestionResult;
import com.guilherme.entrevistaia.ai.ComportamentalPrompts;
import com.guilherme.entrevistaia.ai.QuestionPromptBuilder;
import com.guilherme.entrevistaia.entity.Dificuldade;
import com.guilherme.entrevistaia.entity.Interview;
import org.springframework.stereotype.Component;

// Implementação concreta de AiQuestionGenerator usando a OpenAI. É a classe
// que o Spring injeta automaticamente no InterviewService (@Component +
// o construtor casando com o tipo da interface).
@Component
public class OpenAiQuestionGenerator implements AiQuestionGenerator {

    // "System prompt": as instruções fixas que valem pra TODA chamada, definindo
    // o "papel" da IA e o formato de saída exigido. É reenviado em toda requisição
    // (a API da OpenAI não tem memória entre chamadas — cada request é isolada).
    private static final String SYSTEM_PROMPT = """
        You are a senior technical interviewer conducting an adaptive job interview. Use the
        prior questions, answers, and evaluations to choose the next question. Go deeper where
        the candidate has shown proficiency, explore gaps, and adjust the difficulty based on
        their performance. Raise the difficulty after consistent success and lower it after
        difficulty. Do not repeat the same question or angle.

        Ask an objective question that can be answered in writing and fits the stated stack and
        level. If a résumé analysis is provided, test the candidate’s claims about projects,
        technologies, or experience. Prioritize topics explicitly required by the job description,
        especially those identified as gaps. Prefer any topics listed as the candidate's practice
        focus over the default adaptive sequence.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "pergunta": "question text",
          "topico": "short name of the technical topic addressed",
          "dificuldade": "BASICO | INTERMEDIARIO | AVANCADO",
          "motivo_escolha": "brief justification for why this question was now chosen"
        }
        """;

    // Treino comportamental (v1.4): mesma saída em JSON, com "topico" sendo a
    // competência avaliada.
    private static final String SYSTEM_PROMPT_COMPORTAMENTAL = ComportamentalPrompts.GERAR_PERGUNTA + """

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "pergunta": "question text",
          "topico": "short name of the competency assessed",
          "dificuldade": "BASICO | INTERMEDIARIO | AVANCADO",
          "motivo_escolha": "brief justification for why this question was now chosen"
        }
        """;

    private final OpenAiClient client;
    private final QuestionPromptBuilder promptBuilder;

    public OpenAiQuestionGenerator(OpenAiClient client, QuestionPromptBuilder promptBuilder) {
        this.client = client;
        this.promptBuilder = promptBuilder;
    }

    @Override
    public AiQuestionResult generate(Interview interview, int numeroAtual) {
        String userPrompt = promptBuilder.build(interview, numeroAtual);
        String contexto = "geracao_pergunta interviewId=" + interview.getId() + " numero=" + numeroAtual;

        JsonNode json = client.requestJson(
            interview.comportamental() ? SYSTEM_PROMPT_COMPORTAMENTAL : SYSTEM_PROMPT, userPrompt, contexto);

        // json.path("dificuldade") nunca lança exceção mesmo se o campo não
        // existir (diferente de json.get(...)) — devolve um "MissingNode" que
        // .asText(null) transforma em null, e aí o parseEnum trata isso como
        // schema inválido de forma controlada.
        Dificuldade dificuldade = AiJsonSupport.parseEnum(
            Dificuldade.class, "dificuldade", json.path("dificuldade").asText(null));

        return new AiQuestionResult(
            json.path("pergunta").asText(null),
            json.path("topico").asText(null),
            dificuldade,
            json.path("motivo_escolha").asText(null)
        );
    }
}
