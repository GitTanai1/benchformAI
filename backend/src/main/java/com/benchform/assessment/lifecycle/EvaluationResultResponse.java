package com.benchform.assessment.lifecycle;
import java.math.BigDecimal;
public record EvaluationResultResponse(BigDecimal earnedPoints, BigDecimal possiblePoints, BigDecimal percentage, boolean humanReviewRequired) { public static EvaluationResultResponse from(EvaluationResult r){return new EvaluationResultResponse(r.getEarnedPoints(),r.getPossiblePoints(),r.getPercentage(),r.isHumanReviewRequired());} }
