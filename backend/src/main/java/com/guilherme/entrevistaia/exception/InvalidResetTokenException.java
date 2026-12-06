package com.guilherme.entrevistaia.exception;

// Lançada em POST /auth/reset-password quando o token é desconhecido, já foi
// usado ou expirou. Vira HTTP 400 — do ponto de vista do usuário é "peça um
// link novo". A mensagem é genérica de propósito (não diz qual dos três casos).
public class InvalidResetTokenException extends AppException {
    public InvalidResetTokenException() {
        super("AUTH_RESET_TOKEN_INVALID", "Invalid or expired recovery link. Ask for a new one.", null);
    }
}
