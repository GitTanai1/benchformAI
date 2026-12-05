package com.benchform.assessment.lifecycle;

import com.benchform.assessment.scoring.*;
import com.benchform.questionbank.QuestionType;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.guilherme.entrevistaia.entity.*;
import com.guilherme.entrevistaia.repository.AssessmentRepository;
import com.guilherme.entrevistaia.service.CompanyService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.concurrent.Executor;
import org.slf4j.*;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

/**
 * Database-backed candidate assessment lifecycle. No candidate source is ever
 * executed here: Java programming answers are recorded for human/isolated-runner review.
 */
@Service
public class AssessmentLifecycleService {
 private static final Logger log=LoggerFactory.getLogger(AssessmentLifecycleService.class);
 private final AssessmentSubmissionRepository submissions; private final SubmissionAnswerRepository answers; private final EvaluationJobRepository jobs; private final EvaluationResultRepository results; private final EvaluationEvidenceRepository evidence; private final AssessmentReviewRepository reviews; private final AssessmentRepository assessments; private final CompanyService companies; private final ObjectMapper json; private final Executor executor; private final TransactionTemplate tx; private final int maxAttempts;
 public AssessmentLifecycleService(AssessmentSubmissionRepository s, SubmissionAnswerRepository a, EvaluationJobRepository j, EvaluationResultRepository r, EvaluationEvidenceRepository e, AssessmentReviewRepository rv, AssessmentRepository ar, CompanyService c, ObjectMapper o, @Qualifier("benchformEvaluationExecutor") Executor x, TransactionTemplate t, @Value("${benchform.evaluation.max-attempts:3}") int m){submissions=s;answers=a;jobs=j;results=r;evidence=e;reviews=rv;assessments=ar;companies=c;json=o;executor=x;tx=t;maxAttempts=m;}

 @Transactional public AssessmentSubmission createForInterview(Interview interview){
  if(interview.getAssessment()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"This interview is not an assessment");
  return submissions.findByInterviewId(interview.getId()).orElseGet(()->{var assessment=interview.getAssessment(); if(assessment.getPerguntasFixas().stream().noneMatch(q->q.getQuestionVersion()!=null)) throw new ResponseStatusException(HttpStatus.CONFLICT,"This assessment has no published question-bank versions"); var now=OffsetDateTime.now(); var deadline=now.plusMinutes(assessment.getDurationMinutes()); if(deadline.isAfter(assessment.getExpiraEm())) deadline=assessment.getExpiraEm(); var created=new AssessmentSubmission(); created.setAssessment(assessment);created.setInterview(interview);created.setCandidate(interview.getUser());created.setStatus(SubmissionStatus.IN_PROGRESS);created.setStartedAt(now);created.setDeadlineAt(deadline);return submissions.save(created);});
 }

 @Transactional public void saveAnswer(User candidate, UUID submissionId, UUID assessmentQuestionId, SubmissionAnswerRequest input){
  var submission=owned(candidate,submissionId); assertOpen(submission); var question=submission.getAssessment().getPerguntasFixas().stream().filter(q->q.getId().equals(assessmentQuestionId)&&q.getQuestionVersion()!=null).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Assessment question not found"));
  var answer=answers.findBySubmissionIdAndAssessmentQuestionId(submissionId,assessmentQuestionId).orElseGet(SubmissionAnswer::new); answer.setSubmission(submission);answer.setAssessmentQuestion(question);answer.setSelectedOptionsJson(write(input.selectedOptions()==null?List.of():input.selectedOptions()));answer.setResponseText(blankToNull(input.responseText()));answer.setCodeAnswer(blankToNull(input.codeAnswer()));answer.setSavedAt(OffsetDateTime.now());answers.save(answer);
 }

 @Transactional public void submit(User candidate, UUID submissionId){
  var submission=owned(candidate,submissionId); assertOpen(submission); submission.setStatus(SubmissionStatus.SUBMITTED);submission.setSubmittedAt(OffsetDateTime.now());
  jobs.findBySubmissionId(submissionId).orElseGet(()->{var job=new EvaluationJob();job.setSubmission(submission);job.setStatus(EvaluationJobStatus.PENDING);job.setCreatedAt(OffsetDateTime.now());return jobs.save(job);});
  executor.execute(this::processOneSafely);
 }

 @Scheduled(fixedDelayString="${benchform.evaluation.poll-ms:5000}") public void recoverAndProcess(){ executor.execute(this::processOneSafely); }
 private void processOneSafely(){ try { tx.executeWithoutResult(status->processOne()); } catch(Exception ex){log.error("[BENCHFORM_EVALUATION_WORKER_FAILED]",ex);} }
 private void processOne(){
  var now=OffsetDateTime.now(); var ready=jobs.lockNextReady(now,PageRequest.of(0,1)); if(ready.isEmpty()) return; var job=ready.getFirst();
  if(job.getAttempts()>=maxAttempts){job.setStatus(EvaluationJobStatus.FAILED);job.setLastError("Maximum retry count reached");job.setCompletedAt(now);return;}
  job.setStatus(EvaluationJobStatus.RUNNING);job.setAttempts(job.getAttempts()+1);job.setLeaseUntil(now.plusMinutes(2)); var submission=job.getSubmission(); submission.setStatus(SubmissionStatus.EVALUATING);
  try { evaluate(submission); job.setStatus(EvaluationJobStatus.COMPLETE);job.setCompletedAt(OffsetDateTime.now());job.setLeaseUntil(null); } catch(RuntimeException ex){job.setStatus(EvaluationJobStatus.PENDING);job.setLastError(ex.getMessage());job.setLeaseUntil(null);submission.setStatus(SubmissionStatus.SUBMITTED);throw ex;}
 }
 private void evaluate(AssessmentSubmission submission){
  if(results.findBySubmissionId(submission.getId()).isPresent()){submission.setStatus(SubmissionStatus.EVALUATED);return;}
  var allAnswers=answers.findBySubmissionId(submission.getId()); var answerByQuestion=new HashMap<UUID,SubmissionAnswer>();allAnswers.forEach(a->answerByQuestion.put(a.getAssessmentQuestion().getId(),a));
  var rules=new ArrayList<QuestionScoringRule>();var candidateAnswers=new ArrayList<CandidateAnswer>();var versions=new HashMap<String,com.benchform.questionbank.TechnicalQuestionVersion>();boolean human=false;
  for(var question:submission.getAssessment().getPerguntasFixas()) { if(question.getQuestionVersion()==null) continue; var version=question.getQuestionVersion();var id=version.getId().toString();versions.put(id,version); var kind=kind(version.getType()); rules.add(new QuestionScoringRule(id,kind,readSet(version.getCorrectOptionsJson()),question.getWeight()));var raw=answerByQuestion.get(question.getId());candidateAnswers.add(new CandidateAnswer(id,raw==null?Set.of():readSet(raw.getSelectedOptionsJson()),raw==null?"":Objects.toString(raw.getResponseText(),"")));human|=question.isRequiresHumanReview()||kind==QuestionKind.EXPLANATION||kind==QuestionKind.DEBUGGING||kind==QuestionKind.CODE_REVIEW||kind==QuestionKind.JAVA_CODING; }
  var score=new DeterministicAssessmentEvaluator().evaluate(rules,candidateAnswers);var result=new EvaluationResult();result.setSubmission(submission);result.setEarnedPoints(score.earnedPoints());result.setPossiblePoints(score.possiblePoints());result.setPercentage(score.percentage());result.setHumanReviewRequired(human);result.setCompletedAt(OffsetDateTime.now());results.save(result);
  for(var item:score.evidence()){var row=new EvaluationEvidence();row.setResult(result);row.setQuestionVersion(versions.get(item.questionVersionId()));row.setEarnedPoints(item.earnedPoints());row.setPossiblePoints(item.possiblePoints());row.setRationale(item.rationale());evidence.save(row);} submission.setStatus(SubmissionStatus.EVALUATED);log.info("[BENCHFORM_EVALUATION_COMPLETE] submissionId={} percentage={} humanReview={}",submission.getId(),score.percentage(),human);
 }

 @Transactional public void completeReview(User reviewer, UUID submissionId, ReviewRequest input){
  var employee=companies.comEmpresa(reviewer);var submission=submissions.findById(submissionId).filter(s->s.getAssessment().getCompany().getId().equals(employee.getCompany().getId())).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Submission not found"));if(submission.getStatus()!=SubmissionStatus.EVALUATED)throw new ResponseStatusException(HttpStatus.CONFLICT,"Evaluation must complete before review");var review=reviews.findBySubmissionId(submissionId).orElseGet(AssessmentReview::new);review.setSubmission(submission);review.setReviewer(employee);review.setComments(input.comments().trim());review.setCompletedAt(OffsetDateTime.now());reviews.save(review);submission.setStatus(SubmissionStatus.REVIEWED);
 }
 @Transactional(readOnly=true) public AssessmentSubmission candidateSubmission(User user,UUID id){return owned(user,id);}
 @Transactional(readOnly=true) public EvaluationResult recruiterResult(User user,UUID submissionId){var employee=companies.comEmpresa(user);var submission=submissions.findById(submissionId).filter(s->s.getAssessment().getCompany().getId().equals(employee.getCompany().getId())).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Submission not found"));return results.findBySubmissionId(submission.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Evaluation is not complete"));}
 private AssessmentSubmission owned(User u,UUID id){return submissions.findByIdAndCandidateId(id,u.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Submission not found"));}
 private void assertOpen(AssessmentSubmission s){if(s.getStatus()!=SubmissionStatus.IN_PROGRESS)throw new ResponseStatusException(HttpStatus.CONFLICT,"Submission is no longer editable");if(!s.getDeadlineAt().isAfter(OffsetDateTime.now())){s.setStatus(SubmissionStatus.EXPIRED);throw new ResponseStatusException(HttpStatus.CONFLICT,"Assessment deadline has passed");}}
 private QuestionKind kind(QuestionType type){return switch(type){case MULTIPLE_CHOICE->QuestionKind.SINGLE_CHOICE;case MULTIPLE_SELECT->QuestionKind.MULTI_SELECT;case TECHNICAL_EXPLANATION->QuestionKind.EXPLANATION;case DEBUGGING->QuestionKind.DEBUGGING;case CODE_REVIEW->QuestionKind.CODE_REVIEW;case JAVA_PROGRAMMING->QuestionKind.JAVA_CODING;};}
 private Set<String> readSet(String value){try{return new LinkedHashSet<>(json.readValue(value,new TypeReference<List<String>>(){}));}catch(Exception ex){throw new IllegalStateException("Stored options are invalid",ex);}}
 private String write(List<String> value){try{return json.writeValueAsString(value);}catch(Exception ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Options are invalid",ex);}}
 private static String blankToNull(String value){return value==null||value.isBlank()?null:value.trim();}
}
