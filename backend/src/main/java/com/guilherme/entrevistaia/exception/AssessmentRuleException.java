package com.guilherme.entrevistaia.exception;

import org.springframework.http.HttpStatus;

// Violações das regras de testes de empresa e convites de candidatos
// (AssessmentService), e o bloqueio de feedback nas entrevistas de convite
// (InterviewService). Mesmo esquema da CompanyRuleException: status HTTP junto
// e uma fábrica por regra, com o errorCode estável num lugar só.
public class AssessmentRuleException extends AppException {

    private final HttpStatus status;

    private AssessmentRuleException(String errorCode, String message, HttpStatus status) {
        super(errorCode, message, null);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    // Não existe ou é de outra empresa — as duas viram 404, pra não revelar
    // testes de outras empresas.
    public static AssessmentRuleException naoEncontrado() {
        return new AssessmentRuleException("ASSESSMENT_NOT_FOUND",
            "Test not found in your company.", HttpStatus.NOT_FOUND);
    }

    // A entrevista não existe ou não é deste teste.
    public static AssessmentRuleException resultadoNaoEncontrado() {
        return new AssessmentRuleException("ASSESSMENT_RESULT_NOT_FOUND",
            "Result not found in this test.", HttpStatus.NOT_FOUND);
    }

    // Ligar ou desligar o aviso de conclusão é de quem criou o teste.
    public static AssessmentRuleException soQuemCriou() {
        return new AssessmentRuleException("ASSESSMENT_NOT_CREATOR",
            "Only whoever created this test can change his warnings.", HttpStatus.FORBIDDEN);
    }

    public static AssessmentRuleException encerrado() {
        return new AssessmentRuleException("ASSESSMENT_CLOSED",
            "This test is filed or won.", HttpStatus.CONFLICT);
    }

    // Alguém já começou o teste: mudar as perguntas deixaria os resultados
    // incomparáveis.
    public static AssessmentRuleException bloqueadoParaEdicao() {
        return new AssessmentRuleException("ASSESSMENT_LOCKED",
            "This test has already been started by a candidate and can no longer be edited.",
            HttpStatus.CONFLICT);
    }

    public static AssessmentRuleException perguntasFixasDemais(int total) {
        return new AssessmentRuleException("VALIDATION_ERROR",
            "fixed Questions: at most " + total + " (the total of test questions)",
            HttpStatus.BAD_REQUEST);
    }

    public static AssessmentRuleException emailDeRecrutador() {
        return new AssessmentRuleException("ASSESSMENT_INVITE_RECRUITER_EMAIL",
            "This email belongs to a recruiter account.",
            HttpStatus.CONFLICT);
    }

    public static AssessmentRuleException jaRealizado() {
        return new AssessmentRuleException("ASSESSMENT_ALREADY_TAKEN",
            "This candidate has already taken this test. Company tests cannot be remade.",
            HttpStatus.CONFLICT);
    }

    public static AssessmentRuleException conviteInvalido() {
        return new AssessmentRuleException("ASSESSMENT_INVITE_INVALID",
            "This invitation is not valid: it may have been won, cancelled or already used.",
            HttpStatus.NOT_FOUND);
    }

    // Logado com outra conta: o convite é pessoal.
    public static AssessmentRuleException conviteDeOutraConta() {
        return new AssessmentRuleException("ASSESSMENT_INVITE_WRONG_ACCOUNT",
            "This invitation was sent to another email. Sign in to this email account to take the test.",
            HttpStatus.FORBIDDEN);
    }

    // Entrevista de teste de empresa: nota, avaliação, relatório, leitura do
    // currículo e compartilhamento ficam só com a empresa.
    public static AssessmentRuleException feedbackOculto() {
        return new AssessmentRuleException("INTERVIEW_FEEDBACK_HIDDEN",
            "The result of this test is available only to the company.",
            HttpStatus.FORBIDDEN);
    }
}
