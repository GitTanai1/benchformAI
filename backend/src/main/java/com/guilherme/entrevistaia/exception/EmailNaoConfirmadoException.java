package com.guilherme.entrevistaia.exception;

// Ação que exige o email confirmado (começar treino, revisar currículo, criar
// teste, convidar). Vira 403 EMAIL_NOT_CONFIRMED: o front mostra a mensagem e
// o aviso com "Reenviar email".
public class EmailNaoConfirmadoException extends AppException {

    public EmailNaoConfirmadoException() {
        super("EMAIL_NOT_CONFIRMED",
            "Confirm your email to continue. We sent a link to your inbox; "
                + "if you have not arrived, use \"Resend email\" in the top warning.", null);
    }
}
