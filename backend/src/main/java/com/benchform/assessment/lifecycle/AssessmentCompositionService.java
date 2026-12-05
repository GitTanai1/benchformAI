package com.benchform.assessment.lifecycle;

import com.benchform.questionbank.*;
import com.guilherme.entrevistaia.entity.*;
import com.guilherme.entrevistaia.repository.AssessmentRepository;
import com.guilherme.entrevistaia.service.CompanyService;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Selects append-only bank versions before publication. Versions are never revised in place. */
@Service
public class AssessmentCompositionService {
 private final AssessmentRepository assessments; private final TechnicalQuestionVersionRepository versions; private final CompanyService companies;
 public AssessmentCompositionService(AssessmentRepository a, TechnicalQuestionVersionRepository v, CompanyService c){assessments=a;versions=v;companies=c;}
 @Transactional public void replaceQuestions(User user, UUID assessmentId, List<AssessmentQuestionRequest> requested){
  var company=companies.comEmpresa(user).getCompany(); var assessment=assessments.findById(assessmentId).filter(a->a.getCompany().getId().equals(company.getId())).orElseThrow(()->notFound());
  if (assessment.getStatus()==AssessmentStatus.ARQUIVADO) throw new ResponseStatusException(HttpStatus.CONFLICT,"Archived assessments cannot be composed");
  if(requested==null || requested.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"At least one question is required");
  var selected=new ArrayList<AssessmentQuestion>(); int order=1;
  for(var input:requested){ var version=versions.findById(input.questionVersionId()).filter(v->v.getQuestion().getCompany().getId().equals(company.getId())).orElseThrow(()->notFound());
   var q=new AssessmentQuestion(); q.setAssessment(assessment); q.setOrdem(order++); q.setPergunta(version.getPrompt()); q.setQuestionVersion(version); q.setWeight(input.weight()); q.setRequiresHumanReview(input.requiresHumanReview()); selected.add(q); }
  assessment.getPerguntasFixas().clear(); assessment.getPerguntasFixas().addAll(selected); assessment.setTotalPerguntas(selected.size());
 }
 @Transactional public void publish(User user, UUID assessmentId){
  var company=companies.comEmpresa(user).getCompany(); var assessment=assessments.findById(assessmentId).filter(a->a.getCompany().getId().equals(company.getId())).orElseThrow(()->notFound());
  if(assessment.getStatus()==AssessmentStatus.ARQUIVADO) throw new ResponseStatusException(HttpStatus.CONFLICT,"Archived assessments cannot be published");
  if(assessment.getPerguntasFixas().isEmpty() || assessment.getPerguntasFixas().stream().anyMatch(q->q.getQuestionVersion()==null)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Publish requires question-bank versions for every assessment question");
  assessment.setStatus(AssessmentStatus.ATIVO); assessment.setPublishedAt(java.time.OffsetDateTime.now());
 }
 private static ResponseStatusException notFound(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Assessment or question version not found");}
}
