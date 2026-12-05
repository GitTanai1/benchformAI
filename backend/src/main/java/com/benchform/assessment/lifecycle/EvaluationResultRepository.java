package com.benchform.assessment.lifecycle;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface EvaluationResultRepository extends JpaRepository<EvaluationResult, UUID> { Optional<EvaluationResult> findBySubmissionId(UUID submissionId); }
