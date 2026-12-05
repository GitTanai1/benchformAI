package com.benchform.assessment.lifecycle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface EvaluationEvidenceRepository extends JpaRepository<EvaluationEvidence, UUID> { }
