package com.benchform.assessment.lifecycle;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "assessment_evaluation_results")
public class EvaluationResult {
 @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
 @OneToOne(optional = false) @JoinColumn(name = "submission_id") private AssessmentSubmission submission;
 @Column(name = "earned_points", nullable = false, precision=10, scale=2) private BigDecimal earnedPoints;
 @Column(name = "possible_points", nullable = false, precision=10, scale=2) private BigDecimal possiblePoints;
 @Column(nullable = false, precision=6, scale=2) private BigDecimal percentage;
 @Column(name="human_review_required", nullable=false) private boolean humanReviewRequired;
 @Column(name="completed_at", nullable=false) private OffsetDateTime completedAt;
 public UUID getId(){return id;} public AssessmentSubmission getSubmission(){return submission;} public void setSubmission(AssessmentSubmission v){submission=v;} public BigDecimal getEarnedPoints(){return earnedPoints;} public void setEarnedPoints(BigDecimal v){earnedPoints=v;} public BigDecimal getPossiblePoints(){return possiblePoints;} public void setPossiblePoints(BigDecimal v){possiblePoints=v;} public BigDecimal getPercentage(){return percentage;} public void setPercentage(BigDecimal v){percentage=v;} public boolean isHumanReviewRequired(){return humanReviewRequired;} public void setHumanReviewRequired(boolean v){humanReviewRequired=v;} public OffsetDateTime getCompletedAt(){return completedAt;} public void setCompletedAt(OffsetDateTime v){completedAt=v;}
}
