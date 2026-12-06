package com.guilherme.entrevistaia.ai;

import com.guilherme.entrevistaia.entity.AvaliacaoEtapaStar;
import com.guilherme.entrevistaia.entity.EtapaStar;
import com.guilherme.entrevistaia.entity.Interview;
import com.guilherme.entrevistaia.entity.Question;
import com.guilherme.entrevistaia.entity.ResumeAnalysis;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// Monta o "contexto" que a IA recebe pra decidir a próxima pergunta: stack,
// nível, vaga, leitura de currículo, foco de prática, e o HISTÓRICO completo
// (cada pergunta anterior + resposta + nota + resumo da avaliação). É isso que
// torna a entrevista adaptativa — sem esse histórico, cada pergunta seria
// gerada isoladamente, sem continuidade.
//
// Extraído de OpenAiQuestionGenerator pra ser reaproveitado também pelo
// caminho de streaming (ver InterviewService.prepareNextQuestionPrompt) — o
// FORMATO de saída da IA difere entre os dois (JSON vs. texto delimitado),
// mas o CONTEXTO que ela recebe é exatamente o mesmo, então não faz sentido
// duplicar essa montagem.
@Component
public class QuestionPromptBuilder {

    public String build(Interview interview, int numeroAtual) {
        StringBuilder sb = new StringBuilder();
        boolean comportamental = interview.comportamental();
        if (comportamental) {
            sb.append("Type: Behavioral interview (STAR method)\n");
            sb.append("Position or area: ").append(interview.getStack()).append("\n");
        } else {
            sb.append("Stack: ").append(interview.getStack()).append("\n");
        }
        sb.append("Candidate level: ").append(interview.getNivel()).append("\n");
        sb.append("Question ").append(numeroAtual).append(" of ").append(interview.getTotalPerguntas()).append("\n");

        if (interview.getDescricaoVaga() != null && !interview.getDescricaoVaga().isBlank()) {
            sb.append("\nvacancy description:\n").append(interview.getDescricaoVaga()).append("\n");
        }

        if (interview.getFocoPratica() != null && !interview.getFocoPratica().isBlank()) {
            sb.append("\nPractice focus (gaps from a previous interview to reinforce):\n")
                .append(interview.getFocoPratica()).append("\n");
        }

        ResumeAnalysis resume = interview.getResumeAnalysis();
        if (resume != null) {
            sb.append("\nReading the candidate's resume:\n");
            sb.append("Level perceived by the curriculum: ").append(resume.getNivelPercebidoCurriculo()).append("\n");
            sb.append("Resumo: ").append(resume.getResumo()).append("\n");
            if (!resume.getPontosFortes().isEmpty()) {
                sb.append("Declared strength: ").append(String.join(", ", resume.getPontosFortes())).append("\n");
            }
            if (resume.getAderenciaVagaPercentual() != null) {
                sb.append("Adherence to the position: ").append(resume.getAderenciaVagaPercentual()).append("%\n");
                if (!resume.getGapsVaga().isEmpty()) {
                    sb.append("Gaps in relation to the position: ").append(String.join(", ", resume.getGapsVaga())).append("\n");
                }
            }
        }
        sb.append("\n");

        if (interview.getQuestions().isEmpty()) {
            if (comportamental) {
                sb.append("This is the first question of the interview. Start with a situation ")
                    .append("accessible, compatible with the position or area and level informed.");
            } else {
                sb.append("This is the first question in the interview. Choose an introductory topic ")
                    .append("compatible with the stack and level reported.");
            }
            return sb.toString();
        }

        sb.append("Interview history so far:\n");
        for (Question q : interview.getQuestions()) {
            sb.append("- Question ").append(q.getOrdem()).append(" [").append(q.getTopico())
                .append(" / ").append(q.getDificuldade()).append("]: ").append(q.getPergunta()).append("\n");
            if (q.getAnswer() != null) {
                sb.append("  Applicant's response: ").append(q.getAnswer().getRespostaTexto()).append("\n");
                sb.append("  Evaluation: score ").append(q.getAnswer().getNota())
                    .append(", proficiency level ").append(q.getAnswer().getNivelDominio())
                    .append(", resumo: ").append(q.getAnswer().getResumoAvaliacao()).append("\n");
                if (!q.getAnswer().getStar().isEmpty()) {
                    sb.append("  STAR: ").append(resumoStar(q.getAnswer().getStar())).append("\n");
                }
            }
        }

        return sb.toString();
    }

    // "Situação CLARA, Tarefa FRACA, Ação CLARA, Resultado AUSENTE". Também
    // usado no relatório (ver OpenAiReportGenerator).
    public static String resumoStar(List<AvaliacaoEtapaStar> star) {
        return star.stream()
            .sorted(java.util.Comparator.comparing(AvaliacaoEtapaStar::getEtapa))
            .map(e -> NOMES_ETAPAS.get(e.getEtapa()) + " " + e.getStatus())
            .collect(Collectors.joining(", "));
    }

    private static final Map<EtapaStar, String> NOMES_ETAPAS = Map.of(
        EtapaStar.SITUACAO, "Situation",
        EtapaStar.TAREFA, "Task",
        EtapaStar.ACAO, "Action",
        EtapaStar.RESULTADO, "Result");
}
