package com.benchform.assessment.scoring;

import java.math.BigDecimal;
import java.util.List;

public record AssessmentScore(BigDecimal earnedPoints, BigDecimal possiblePoints, BigDecimal percentage, List<ScoreEvidence> evidence) {
    public AssessmentScore {
        evidence = List.copyOf(evidence);
    }
}
