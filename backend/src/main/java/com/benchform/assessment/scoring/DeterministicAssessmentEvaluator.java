package com.benchform.assessment.scoring;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;

/**
 * Provider-independent scoring for objective evidence. Subjective and coding
 * answers intentionally remain pending human or isolated-execution review.
 */
public final class DeterministicAssessmentEvaluator {
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    public AssessmentScore evaluate(List<QuestionScoringRule> rules, List<CandidateAnswer> answers) {
        var byVersion = answers.stream().collect(java.util.stream.Collectors.toMap(
            CandidateAnswer::questionVersionId, answer -> answer, (first, ignored) -> first));
        var evidence = rules.stream().map(rule -> score(rule, byVersion.get(rule.questionVersionId()))).toList();
        var earned = evidence.stream().map(ScoreEvidence::earnedPoints).reduce(BigDecimal.ZERO, BigDecimal::add);
        var possible = evidence.stream().map(ScoreEvidence::possiblePoints).reduce(BigDecimal.ZERO, BigDecimal::add);
        var percentage = possible.signum() == 0 ? BigDecimal.ZERO
            : earned.multiply(ONE_HUNDRED).divide(possible, 2, RoundingMode.HALF_UP);
        return new AssessmentScore(earned, possible, percentage, evidence);
    }

    private ScoreEvidence score(QuestionScoringRule rule, CandidateAnswer answer) {
        if (rule.kind() != QuestionKind.SINGLE_CHOICE && rule.kind() != QuestionKind.MULTI_SELECT) {
            return new ScoreEvidence(rule.questionVersionId(), BigDecimal.ZERO, rule.maximumPoints(),
                "Pending human review or isolated coding execution.");
        }
        Set<String> selected = answer == null ? Set.of() : answer.selectedOptions();
        long matches = selected.stream().filter(rule.correctOptions()::contains).count();
        long incorrect = selected.stream().filter(option -> !rule.correctOptions().contains(option)).count();
        BigDecimal ratio = BigDecimal.valueOf(Math.max(0, matches - incorrect))
            .divide(BigDecimal.valueOf(rule.correctOptions().size()), 4, RoundingMode.HALF_UP);
        BigDecimal earned = rule.maximumPoints().multiply(ratio).setScale(2, RoundingMode.HALF_UP);
        return new ScoreEvidence(rule.questionVersionId(), earned, rule.maximumPoints(),
            "Deterministic objective scoring: " + matches + " correct, " + incorrect + " incorrect selections.");
    }
}
