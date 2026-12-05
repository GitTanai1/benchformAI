package com.benchform.assessment.scoring;

import java.math.BigDecimal;

/** Auditable result for a single response; not an automated hiring decision. */
public record ScoreEvidence(String questionVersionId, BigDecimal earnedPoints, BigDecimal possiblePoints, String rationale) { }
