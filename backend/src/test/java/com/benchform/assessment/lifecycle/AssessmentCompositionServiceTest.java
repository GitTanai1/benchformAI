package com.benchform.assessment.lifecycle;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.benchform.questionbank.*;
import com.guilherme.entrevistaia.entity.*;
import com.guilherme.entrevistaia.repository.AssessmentRepository;
import com.guilherme.entrevistaia.service.CompanyService;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class AssessmentCompositionServiceTest {
 private final AssessmentRepository assessments=mock(AssessmentRepository.class);
 private final TechnicalQuestionVersionRepository versions=mock(TechnicalQuestionVersionRepository.class);
 private final CompanyService companies=mock(CompanyService.class);
 private final AssessmentCompositionService service=new AssessmentCompositionService(assessments,versions,companies);

 @Test void onlyPublishesWhenEveryQuestionIsAVersionedBankQuestion(){
  var company=company(); var recruiter=recruiter(company); var assessment=assessment(company); var question=new AssessmentQuestion(); question.setQuestionVersion(version(company)); assessment.getPerguntasFixas().add(question);
  when(companies.comEmpresa(recruiter)).thenReturn(recruiter); when(assessments.findById(assessment.getId())).thenReturn(Optional.of(assessment));
  service.publish(recruiter,assessment.getId());
  assertThat(assessment.getStatus()).isEqualTo(AssessmentStatus.ATIVO); assertThat(assessment.getPublishedAt()).isNotNull();
 }

 @Test void rejectsPublicationWithLegacyMutableQuestionText(){
  var company=company(); var recruiter=recruiter(company); var assessment=assessment(company); assessment.getPerguntasFixas().add(new AssessmentQuestion());
  when(companies.comEmpresa(recruiter)).thenReturn(recruiter); when(assessments.findById(assessment.getId())).thenReturn(Optional.of(assessment));
  assertThatThrownBy(()->service.publish(recruiter,assessment.getId())).isInstanceOf(ResponseStatusException.class).hasMessageContaining("question-bank versions");
  assertThat(assessment.getStatus()).isEqualTo(AssessmentStatus.DRAFT);
 }

 private static Company company(){var c=new Company();c.setId(UUID.randomUUID());return c;}
 private static User recruiter(Company c){var u=new User();u.setCompany(c);return u;}
 private static Assessment assessment(Company c){var a=new Assessment();a.setId(UUID.randomUUID());a.setCompany(c);a.setStatus(AssessmentStatus.DRAFT);return a;}
 private static TechnicalQuestionVersion version(Company c){var parent=new TechnicalQuestion();parent.setCompany(c);var v=new TechnicalQuestionVersion();v.setQuestion(parent);v.setType(QuestionType.MULTIPLE_CHOICE);v.setPrompt("Which collection preserves insertion order?");return v;}
}
