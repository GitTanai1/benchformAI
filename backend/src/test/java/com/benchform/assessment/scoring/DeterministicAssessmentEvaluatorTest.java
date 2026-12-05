package com.benchform.assessment.scoring;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class DeterministicAssessmentEvaluatorTest {
    private final DeterministicAssessmentEvaluator evaluator = new DeterministicAssessmentEvaluator();

    @Test
    void awardsPartialCreditAndPersistsExplainableEvidence() {
        var rule = new QuestionScoringRule("java-streams-v3", QuestionKind.MULTI_SELECT,
            Set.of("map", "filter"), new BigDecimal("10"));
        var result = evaluator.evaluate(List.of(rule), List.of(
            new CandidateAnswer("java-streams-v3", Set.of("map"), "")));

        assertThat(result.earnedPoints()).isEqualByComparingTo("5.00");
        assertThat(result.percentage()).isEqualByComparingTo("50.00");
        assertThat(result.evidence().getFirst().rationale()).contains("1 correct");
    }

    @Test
    void doesNotLetAnAiOrTextAnswerCreateAnAutomaticScore() {
        var rule = new QuestionScoringRule("review-v1", QuestionKind.CODE_REVIEW, Set.of(), new BigDecimal("8"));
        var result = evaluator.evaluate(List.of(rule), List.of(
            new CandidateAnswer("review-v1", Set.of(), "Looks safe")));

        assertThat(result.earnedPoints()).isZero();
        assertThat(result.evidence().getFirst().rationale()).contains("Pending human review");
    }
}
