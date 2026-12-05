package com.benchform.assessment.lifecycle;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface SubmissionAnswerRepository extends JpaRepository<SubmissionAnswer, UUID> { Optional<SubmissionAnswer> findBySubmissionIdAndAssessmentQuestionId(UUID submissionId, UUID assessmentQuestionId); List<SubmissionAnswer> findBySubmissionId(UUID submissionId); }
