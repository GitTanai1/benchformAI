package com.benchform.assessment.scoring;

import java.math.BigDecimal;
import java.util.Set;

/** Immutable, publishable scoring rule. Later question edits cannot mutate it. */
public record QuestionScoringRule(
    String questionVersionId,
    QuestionKind kind,
    Set<String> correctOptions,
    BigDecimal maximumPoints
) {
    public QuestionScoringRule {
        if (questionVersionId == null || questionVersionId.isBlank()) {
            throw new IllegalArgumentException("A published question version is required");
        }
        if (kind == null || maximumPoints == null || maximumPoints.signum() <= 0) {
            throw new IllegalArgumentException("Question kind and positive maximum points are required");
        }
        correctOptions = correctOptions == null ? Set.of() : Set.copyOf(correctOptions);
        if ((kind == QuestionKind.SINGLE_CHOICE || kind == QuestionKind.MULTI_SELECT) && correctOptions.isEmpty()) {
            throw new IllegalArgumentException("Objective questions require one or more correct options");
        }
    }
}
