package com.benchform.assessment.lifecycle;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "assessment_evaluation_jobs")
public class EvaluationJob {
 @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
 @OneToOne(optional = false) @JoinColumn(name = "submission_id") private AssessmentSubmission submission;
 @Enumerated(EnumType.STRING) @Column(nullable = false) private EvaluationJobStatus status;
 @Column(nullable = false) private int attempts;
 @Column(name = "lease_until") private OffsetDateTime leaseUntil;
 @Column(name = "last_error", columnDefinition = "text") private String lastError;
 @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
 @Column(name = "completed_at") private OffsetDateTime completedAt;
 public UUID getId(){return id;} public AssessmentSubmission getSubmission(){return submission;} public void setSubmission(AssessmentSubmission v){submission=v;} public EvaluationJobStatus getStatus(){return status;} public void setStatus(EvaluationJobStatus v){status=v;} public int getAttempts(){return attempts;} public void setAttempts(int v){attempts=v;} public OffsetDateTime getLeaseUntil(){return leaseUntil;} public void setLeaseUntil(OffsetDateTime v){leaseUntil=v;} public String getLastError(){return lastError;} public void setLastError(String v){lastError=v;} public OffsetDateTime getCreatedAt(){return createdAt;} public void setCreatedAt(OffsetDateTime v){createdAt=v;} public OffsetDateTime getCompletedAt(){return completedAt;} public void setCompletedAt(OffsetDateTime v){completedAt=v;}
}
