package com.guilherme.entrevistaia.exception;

import org.springframework.http.HttpStatus;

// Violações das regras de empresa/equipe (CompanyService). Uma classe só, com o
// status HTTP junto, em vez de uma exceção + um handler por regra: são muitas
// regras pequenas, todas tratadas igual pelo GlobalExceptionHandler. Cada uma
// tem uma fábrica com nome próprio, o que mantém o errorCode estável num lugar só.
public class CompanyRuleException extends AppException {

    private final HttpStatus status;

    private CompanyRuleException(String errorCode, String message, HttpStatus status) {
        super(errorCode, message, null);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    public static CompanyRuleException nomeEmpresaObrigatorio() {
        return new CompanyRuleException("VALIDATION_ERROR",
            "company name: required for recruiter account", HttpStatus.BAD_REQUEST);
    }

    // Recrutador sem empresa (foi removido da equipe) — o front mostra o
    // formulário de criar uma nova.
    public static CompanyRuleException semEmpresa() {
        return new CompanyRuleException("COMPANY_NOT_FOUND",
            "You're not part of any company.", HttpStatus.NOT_FOUND);
    }

    public static CompanyRuleException jaTemEmpresa() {
        return new CompanyRuleException("COMPANY_ALREADY_EXISTS",
            "You're already part of a company.", HttpStatus.CONFLICT);
    }

    public static CompanyRuleException adminObrigatorio() {
        return new CompanyRuleException("COMPANY_ADMIN_REQUIRED",
            "Only company administrators can do that.", HttpStatus.FORBIDDEN);
    }

    public static CompanyRuleException membroNaoEncontrado() {
        return new CompanyRuleException("COMPANY_MEMBER_NOT_FOUND",
            "Member not found in your company.", HttpStatus.NOT_FOUND);
    }

    public static CompanyRuleException ultimoAdmin() {
        return new CompanyRuleException("COMPANY_LAST_ADMIN",
            "The company needs at least one administrator. Promote another member before.",
            HttpStatus.CONFLICT);
    }

    public static CompanyRuleException naoPodeRemoverASiMesmo() {
        return new CompanyRuleException("COMPANY_CANNOT_REMOVE_SELF",
            "You can't remove yourself from the team.", HttpStatus.CONFLICT);
    }

    public static CompanyRuleException corInvalida() {
        return new CompanyRuleException("COMPANY_COLOR_INVALID",
            "Invalid color. Use #RRGGBB format, as #0f766e.", HttpStatus.BAD_REQUEST);
    }

    public static CompanyRuleException siteInvalido() {
        return new CompanyRuleException("COMPANY_SITE_INVALID",
            "Invalid website. Use an address like https://suaempresa.com.br.", HttpStatus.BAD_REQUEST);
    }

    public static CompanyRuleException conviteInvalido() {
        return new CompanyRuleException("COMPANY_INVITE_INVALID",
            "This invitation is not valid: it may have expired, cancelled or already used.",
            HttpStatus.NOT_FOUND);
    }
}
