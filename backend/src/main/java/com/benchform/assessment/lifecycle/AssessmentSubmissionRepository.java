package com.benchform.assessment.lifecycle;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface AssessmentSubmissionRepository extends JpaRepository<AssessmentSubmission, UUID> { Optional<AssessmentSubmission> findByInterviewId(UUID interviewId); Optional<AssessmentSubmission> findByIdAndCandidateId(UUID id, UUID candidateId); List<AssessmentSubmission> findByAssessmentIdOrderBySubmittedAtDesc(UUID assessmentId); }
