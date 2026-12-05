package com.benchform.assessment.lifecycle;

import com.guilherme.entrevistaia.entity.User;
import com.guilherme.entrevistaia.service.AssessmentService;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class AssessmentLifecycleController {
 private final AssessmentCompositionService composition; private final AssessmentLifecycleService lifecycle; private final AssessmentService assessments;
 public AssessmentLifecycleController(AssessmentCompositionService c,AssessmentLifecycleService l,AssessmentService a){composition=c;lifecycle=l;assessments=a;}
 @PutMapping("/assessments/{assessmentId}/bank-questions") @ResponseStatus(HttpStatus.NO_CONTENT) public void compose(@AuthenticationPrincipal User user,@PathVariable UUID assessmentId,@Valid @RequestBody List<AssessmentQuestionRequest> questions){composition.replaceQuestions(user,assessmentId,questions);}
 @PostMapping("/assessments/{assessmentId}/publish") @ResponseStatus(HttpStatus.NO_CONTENT) public void publish(@AuthenticationPrincipal User user,@PathVariable UUID assessmentId){composition.publish(user,assessmentId);}
 @PostMapping("/assessment-submissions/invites/{inviteId}/accept") public ResponseEntity<SubmissionResponse> accept(@AuthenticationPrincipal User user,@PathVariable UUID inviteId,@RequestParam(required=false) String token){var interview=assessments.aceitar(user,inviteId,token);return ResponseEntity.status(HttpStatus.CREATED).body(SubmissionResponse.from(lifecycle.createForInterview(interview)));}
 @GetMapping("/assessment-submissions/{submissionId}") public SubmissionResponse candidate(@AuthenticationPrincipal User user,@PathVariable UUID submissionId){return SubmissionResponse.from(lifecycle.candidateSubmission(user,submissionId));}
 @PutMapping("/assessment-submissions/{submissionId}/answers/{questionId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void autosave(@AuthenticationPrincipal User user,@PathVariable UUID submissionId,@PathVariable UUID questionId,@Valid @RequestBody SubmissionAnswerRequest request){lifecycle.saveAnswer(user,submissionId,questionId,request);}
 @PostMapping("/assessment-submissions/{submissionId}/submit") @ResponseStatus(HttpStatus.ACCEPTED) public void submit(@AuthenticationPrincipal User user,@PathVariable UUID submissionId){lifecycle.submit(user,submissionId);}
 @GetMapping("/assessments/submissions/{submissionId}/result") public EvaluationResultResponse result(@AuthenticationPrincipal User user,@PathVariable UUID submissionId){return EvaluationResultResponse.from(lifecycle.recruiterResult(user,submissionId));}
 @PostMapping("/assessments/submissions/{submissionId}/review") @ResponseStatus(HttpStatus.NO_CONTENT) public void review(@AuthenticationPrincipal User user,@PathVariable UUID submissionId,@Valid @RequestBody ReviewRequest request){lifecycle.completeReview(user,submissionId,request);}
}
