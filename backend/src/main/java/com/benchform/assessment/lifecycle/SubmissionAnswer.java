package com.benchform.assessment.lifecycle;

import com.guilherme.entrevistaia.entity.AssessmentQuestion;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "assessment_submission_answers", uniqueConstraints = @UniqueConstraint(columnNames = {"submission_id", "assessment_question_id"}))
public class SubmissionAnswer {
 @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
 @ManyToOne(optional = false) @JoinColumn(name = "submission_id") private AssessmentSubmission submission;
 @ManyToOne(optional = false) @JoinColumn(name = "assessment_question_id") private AssessmentQuestion assessmentQuestion;
 @Column(name = "selected_options_json", nullable = false, columnDefinition = "text") private String selectedOptionsJson = "[]";
 @Column(name = "response_text", columnDefinition = "text") private String responseText;
 @Column(name = "code_answer", columnDefinition = "text") private String codeAnswer;
 @Column(name = "saved_at", nullable = false) private OffsetDateTime savedAt;
 public UUID getId(){return id;} public AssessmentSubmission getSubmission(){return submission;} public void setSubmission(AssessmentSubmission v){submission=v;} public AssessmentQuestion getAssessmentQuestion(){return assessmentQuestion;} public void setAssessmentQuestion(AssessmentQuestion v){assessmentQuestion=v;} public String getSelectedOptionsJson(){return selectedOptionsJson;} public void setSelectedOptionsJson(String v){selectedOptionsJson=v;} public String getResponseText(){return responseText;} public void setResponseText(String v){responseText=v;} public String getCodeAnswer(){return codeAnswer;} public void setCodeAnswer(String v){codeAnswer=v;} public OffsetDateTime getSavedAt(){return savedAt;} public void setSavedAt(OffsetDateTime v){savedAt=v;}
}
