package com.benchform.assessment.lifecycle;

import com.guilherme.entrevistaia.entity.*;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "assessment_submissions")
public class AssessmentSubmission {
 @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
 @ManyToOne(optional = false) @JoinColumn(name = "assessment_id") private Assessment assessment;
 @OneToOne(optional = false) @JoinColumn(name = "interview_id") private Interview interview;
 @ManyToOne(optional = false) @JoinColumn(name = "candidate_id") private User candidate;
 @Enumerated(EnumType.STRING) @Column(nullable = false) private SubmissionStatus status;
 @Column(name = "started_at", nullable = false) private OffsetDateTime startedAt;
 @Column(name = "deadline_at", nullable = false) private OffsetDateTime deadlineAt;
 @Column(name = "submitted_at") private OffsetDateTime submittedAt;
 @Version private long version;
 public UUID getId(){return id;} public Assessment getAssessment(){return assessment;} public void setAssessment(Assessment v){assessment=v;} public Interview getInterview(){return interview;} public void setInterview(Interview v){interview=v;} public User getCandidate(){return candidate;} public void setCandidate(User v){candidate=v;} public SubmissionStatus getStatus(){return status;} public void setStatus(SubmissionStatus v){status=v;} public OffsetDateTime getStartedAt(){return startedAt;} public void setStartedAt(OffsetDateTime v){startedAt=v;} public OffsetDateTime getDeadlineAt(){return deadlineAt;} public void setDeadlineAt(OffsetDateTime v){deadlineAt=v;} public OffsetDateTime getSubmittedAt(){return submittedAt;} public void setSubmittedAt(OffsetDateTime v){submittedAt=v;}
}
