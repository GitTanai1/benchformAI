package com.benchform.assessment.lifecycle;

import com.guilherme.entrevistaia.entity.User;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name="assessment_reviews")
public class AssessmentReview {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @OneToOne(optional=false) @JoinColumn(name="submission_id") private AssessmentSubmission submission;
 @ManyToOne(optional=false) @JoinColumn(name="reviewer_id") private User reviewer;
 @Column(nullable=false,columnDefinition="text") private String comments;
 @Column(name="completed_at",nullable=false) private OffsetDateTime completedAt;
 public void setSubmission(AssessmentSubmission v){submission=v;} public void setReviewer(User v){reviewer=v;} public void setComments(String v){comments=v;} public void setCompletedAt(OffsetDateTime v){completedAt=v;}
}
