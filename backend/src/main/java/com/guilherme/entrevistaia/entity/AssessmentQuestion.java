package com.guilherme.entrevistaia.entity;

import com.benchform.questionbank.TechnicalQuestionVersion;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

// Pergunta fixa de um teste, escrita pelo recrutador. Na entrevista, as fixas
// são feitas primeiro, nesta ordem (ver InterviewService.getNextQuestion); as
// que faltarem para chegar em totalPerguntas, a IA gera.
@Entity
@Table(name = "assessment_questions")
public class AssessmentQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "assessment_id", nullable = false)
    private Assessment assessment;

    // 1, 2, 3... — vira a ordem da Question na entrevista.
    @Column(nullable = false)
    private Integer ordem;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String pergunta;

    // A version is append-only in the question bank, so this reference is the
    // immutable prompt/rubric selected when the assessment is published.
    @ManyToOne
    @JoinColumn(name = "question_version_id")
    private TechnicalQuestionVersion questionVersion;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal weight = BigDecimal.ONE;

    @Column(name = "requires_human_review", nullable = false)
    private boolean requiresHumanReview;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Assessment getAssessment() { return assessment; }
    public void setAssessment(Assessment assessment) { this.assessment = assessment; }

    public Integer getOrdem() { return ordem; }
    public void setOrdem(Integer ordem) { this.ordem = ordem; }

    public String getPergunta() { return pergunta; }
    public void setPergunta(String pergunta) { this.pergunta = pergunta; }

    public TechnicalQuestionVersion getQuestionVersion() { return questionVersion; }
    public void setQuestionVersion(TechnicalQuestionVersion questionVersion) { this.questionVersion = questionVersion; }

    public BigDecimal getWeight() { return weight; }
    public void setWeight(BigDecimal weight) { this.weight = weight; }

    public boolean isRequiresHumanReview() { return requiresHumanReview; }
    public void setRequiresHumanReview(boolean requiresHumanReview) { this.requiresHumanReview = requiresHumanReview; }
}
