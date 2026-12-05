package com.benchform.assessment.lifecycle;

import com.benchform.questionbank.TechnicalQuestionVersion;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity @Table(name = "assessment_evaluation_evidence")
public class EvaluationEvidence {
 @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
 @ManyToOne(optional=false) @JoinColumn(name="result_id") private EvaluationResult result;
 @ManyToOne(optional=false) @JoinColumn(name="question_version_id") private TechnicalQuestionVersion questionVersion;
 @Column(name="earned_points",nullable=false,precision=10,scale=2) private BigDecimal earnedPoints;
 @Column(name="possible_points",nullable=false,precision=10,scale=2) private BigDecimal possiblePoints;
 @Column(nullable=false,columnDefinition="text") private String rationale;
 public void setResult(EvaluationResult v){result=v;} public void setQuestionVersion(TechnicalQuestionVersion v){questionVersion=v;} public void setEarnedPoints(BigDecimal v){earnedPoints=v;} public void setPossiblePoints(BigDecimal v){possiblePoints=v;} public void setRationale(String v){rationale=v;}
}
