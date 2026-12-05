package com.benchform.assessment.lifecycle;
import java.time.OffsetDateTime;
import java.util.UUID;
public record SubmissionResponse(UUID id, UUID assessmentId, SubmissionStatus status, OffsetDateTime deadlineAt, OffsetDateTime submittedAt) { public static SubmissionResponse from(AssessmentSubmission s){return new SubmissionResponse(s.getId(),s.getAssessment().getId(),s.getStatus(),s.getDeadlineAt(),s.getSubmittedAt());} }
