package com.guilherme.entrevistaia.exception;

import org.springframework.http.HttpStatus;

// Imagem recusada no upload ou não encontrada (ImageService). Mesmo esquema da
// CompanyRuleException: status HTTP junto e uma fábrica por regra.
public class ImageRuleException extends AppException {

    private final HttpStatus status;

    private ImageRuleException(String errorCode, String message, HttpStatus status) {
        super(errorCode, message, null);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    public static ImageRuleException vazia() {
        return new ImageRuleException("IMAGE_INVALID", "Send an image.", HttpStatus.BAD_REQUEST);
    }

    public static ImageRuleException formatoInvalido() {
        return new ImageRuleException("IMAGE_INVALID",
            "Format not accepted. Use PNG, JPEG or WebP.", HttpStatus.BAD_REQUEST);
    }

    public static ImageRuleException grandeDemais(int maxKb) {
        return new ImageRuleException("IMAGE_TOO_LARGE",
            "The image goes from " + maxKb + " KB.", HttpStatus.BAD_REQUEST);
    }

    public static ImageRuleException fotoSoRecrutador() {
        return new ImageRuleException("ACCOUNT_PHOTO_RECRUITER_ONLY",
            "Only recruiter's accounts have a photo.", HttpStatus.FORBIDDEN);
    }

    public static ImageRuleException naoEncontrada() {
        return new ImageRuleException("RESOURCE_NOT_FOUND", "Image not found.", HttpStatus.NOT_FOUND);
    }
}
