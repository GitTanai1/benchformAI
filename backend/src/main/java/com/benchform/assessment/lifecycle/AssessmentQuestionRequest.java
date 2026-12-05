package com.benchform.assessment.lifecycle;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;
public record AssessmentQuestionRequest(@NotNull UUID questionVersionId, @NotNull @DecimalMin("0.01") @DecimalMax("1000") BigDecimal weight, boolean requiresHumanReview) { }
