package com.benchform.assessment.lifecycle;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface AssessmentReviewRepository extends JpaRepository<AssessmentReview, UUID> { Optional<AssessmentReview> findBySubmissionId(UUID submissionId); }
