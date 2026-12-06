package com.guilherme.entrevistaia.ai.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.guilherme.entrevistaia.ai.AiWeaknessGrouper;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

// Implementação de AiWeaknessGrouper com a OpenAI. Só devolve o que a IA
// mandou, já tipado; quem filtra os temas (mínimo de 2 treinos, números
// válidos) é o PontosFracosService.
@Component
public class OpenAiWeaknessGrouper implements AiWeaknessGrouper {

    private static final String SYSTEM_PROMPT = """
        You're a technical mentor analyzing a candidate's history of interview training.
        You get the weak points pointed out in the report of each training, numbered.
        Group the weak points that deal with the same subject, even written with different words,
        Return only themes that occur in at least two different practice interviews.
        Each theme should have a short name (up to 6 words) and a description of a phrase, addressed
        to the candidate (you), describing what to improve. Sort by frequency, highest first.
        Do not invent themes. If none qualify, return an empty list.

        Answer ONLY with a valid JSON object without any additional text in the format:
        {
          "temas": [
            {"tema": "short name", "descricao": "one sentence", "treinos": [1, 3]}
          ]
        }
        """;

    private final OpenAiClient client;

    public OpenAiWeaknessGrouper(OpenAiClient client) {
        this.client = client;
    }

    @Override
    public List<Tema> agrupar(List<Treino> treinos) {
        JsonNode json = client.requestJson(SYSTEM_PROMPT, buildUserPrompt(treinos),
            "agrupamento_pontos_fracos treinos=" + treinos.size());

        List<Tema> temas = new ArrayList<>();
        json.path("temas").forEach(node -> {
            List<Integer> numeros = new ArrayList<>();
            node.path("treinos").forEach(n -> { if (n.canConvertToInt()) numeros.add(n.asInt()); });
            temas.add(new Tema(node.path("tema").asText(""), node.path("descricao").asText(""), numeros));
        });
        return temas;
    }

    private String buildUserPrompt(List<Treino> treinos) {
        StringBuilder sb = new StringBuilder("Weak points of each training:\n");
        for (Treino t : treinos) {
            sb.append("\nPractice interview ").append(t.numero()).append(" (").append(t.stack())
                .append(" · ").append(t.nivel()).append("):\n");
            t.pontosFracos().forEach(p -> sb.append("- ").append(p).append("\n"));
        }
        return sb.toString();
    }
}
