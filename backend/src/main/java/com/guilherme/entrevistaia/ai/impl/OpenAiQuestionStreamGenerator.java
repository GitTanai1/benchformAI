package com.guilherme.entrevistaia.ai.impl;

import com.guilherme.entrevistaia.ai.AiQuestionResult;
import com.guilherme.entrevistaia.ai.AiQuestionStreamGenerator;
import com.guilherme.entrevistaia.ai.ComportamentalPrompts;
import com.guilherme.entrevistaia.entity.Dificuldade;
import com.guilherme.entrevistaia.entity.TipoEntrevista;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.function.Consumer;

// Implementação concreta de AiQuestionStreamGenerator. Usa um formato de saída
// DIFERENTE do gerador não-streaming (que pede JSON): aqui a IA escreve
// primeiro os metadados (tópico/dificuldade), depois um marcador "###", e só
// então o texto da pergunta em si. Isso é proposital — response_format
// json_object não é compatível com streaming de forma útil (o texto útil pro
// candidato ficaria misturado com sintaxe de JSON e aspas escapadas mid-stream);
// com metadados ANTES do marcador, tudo que vem DEPOIS pode ser repassado pro
// front cru, sem nenhum parsing/escaping no caminho crítico do streaming.
@Component
public class OpenAiQuestionStreamGenerator implements AiQuestionStreamGenerator {

    private static final Logger log = LoggerFactory.getLogger(OpenAiQuestionStreamGenerator.class);
    private static final String MARCADOR = "###";

    private static final String SYSTEM_PROMPT = """
        You are a senior technical interviewer conducting an adaptive job interview. Use the
        prior questions, answers, and evaluations to choose the next question. Go deeper where
        the candidate has shown proficiency, explore gaps, and adjust difficulty based on their
        performance. Do not repeat the same question or angle. Ask an objective question that
        can be answered in writing and fits the stated stack and level. Use any résumé analysis,
        job description, or stated practice focus to guide the choice of topic.

        Return plain text only, in exactly this order. Do not translate the metadata keys or
        difficulty values, and do not repeat the metadata after the delimiter.

        TOPICO: a short English topic name
        DIFICULDADE: BASICO or INTERMEDIARIO or AVANCADO
        ###
        English question text (one or more sentences)
        """;

    // Treino comportamental (v1.4): o mesmo formato com marcador, e TOPICO
    // sendo a competência avaliada.
    private static final String SYSTEM_PROMPT_COMPORTAMENTAL = ComportamentalPrompts.GERAR_PERGUNTA + """
        Return plain text only, in exactly this order. Do not translate the metadata keys or
        difficulty values, and do not repeat the metadata after the delimiter.

        TOPICO: a short English competency name
        DIFICULDADE: BASICO or INTERMEDIARIO or AVANCADO
        ###
        English question text (one or more sentences)
        """;

    private final OpenAiStreamingClient client;

    public OpenAiQuestionStreamGenerator(OpenAiStreamingClient client) {
        this.client = client;
    }

    @Override
    public AiQuestionResult generateStreaming(TipoEntrevista tipo, String userPrompt, Consumer<String> onDelta) {
        StringBuilder metaBuffer = new StringBuilder();
        StringBuilder perguntaBuffer = new StringBuilder();
        boolean[] passouMarcador = { false };
        String systemPrompt = tipo == TipoEntrevista.COMPORTAMENTAL ? SYSTEM_PROMPT_COMPORTAMENTAL : SYSTEM_PROMPT;

        client.streamChatCompletion(systemPrompt, userPrompt, delta -> {
            if (passouMarcador[0]) {
                perguntaBuffer.append(delta);
                onDelta.accept(delta);
                return;
            }

            metaBuffer.append(delta);
            int idx = metaBuffer.indexOf(MARCADOR);
            if (idx >= 0) {
                passouMarcador[0] = true;
                String resto = metaBuffer.substring(idx + MARCADOR.length());
                metaBuffer.setLength(idx);
                // Só o primeiro \n depois do marcador é só formatação —
                // preserva o resto (a pergunta pode legitimamente ter quebras de linha).
                if (resto.startsWith("\n")) resto = resto.substring(1);
                if (resto.startsWith("\r\n")) resto = resto.substring(2);
                if (!resto.isEmpty()) {
                    perguntaBuffer.append(resto);
                    onDelta.accept(resto);
                }
            }
        });

        String topico = extrairCampo(metaBuffer.toString(), "TOPICO");
        String dificuldadeTexto = extrairCampo(metaBuffer.toString(), "DIFICULDADE");
        Dificuldade dificuldade = parseDificuldade(dificuldadeTexto);
        String pergunta = perguntaBuffer.toString().trim();

        // Se o marcador nunca apareceu (a IA fugiu do formato pedido — raro,
        // mas o candidato não pode ficar com uma pergunta em branco por causa
        // disso), usa TUDO que veio como pergunta e cai pra um padrão sensato
        // de metadados em vez de derrubar a requisição inteira.
        if (pergunta.isEmpty()) {
            log.warn("[STREAM_QUESTION_FORMAT_FALLBACK] marcador '###' não encontrado na resposta da IA");
            pergunta = metaBuffer.toString().trim();
            topico = topico != null ? topico : "Geral";
            dificuldade = dificuldade != null ? dificuldade : Dificuldade.INTERMEDIARIO;
        }

        return new AiQuestionResult(pergunta, topico, dificuldade, null);
    }

    private String extrairCampo(String bloco, String chave) {
        for (String linha : bloco.split("\n")) {
            String trimmed = linha.trim();
            if (trimmed.regionMatches(true, 0, chave + ":", 0, chave.length() + 1)) {
                return trimmed.substring(chave.length() + 1).trim();
            }
        }
        return null;
    }

    private Dificuldade parseDificuldade(String valor) {
        if (valor == null) return null;
        try {
            return Dificuldade.valueOf(valor.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
