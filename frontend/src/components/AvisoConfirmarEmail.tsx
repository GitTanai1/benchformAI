import { useEffect, useState } from 'react';
import { accountApi } from '../api/accountApi';
import { useAuth } from '../hooks/useAuth';

// Aviso no topo para quem ainda não confirmou o email (v1.4, item 3). A conta
// entra e navega, mas o backend barra começar treino, revisar currículo e
// criar ou convidar em testes até a pessoa abrir o link do email.
export function AvisoConfirmarEmail() {
  const { isAuthenticated, emailConfirmado, setEmailConfirmado } = useAuth();
  const [email, setEmail] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const pendente = isAuthenticated && !emailConfirmado;

  // Ao aparecer, confere no servidor: a pessoa pode ter confirmado em outro
  // aparelho ou aba. Também traz o email para o texto do aviso.
  useEffect(() => {
    if (!pendente) return;
    let ativo = true;
    accountApi.get()
      .then(conta => {
        if (!ativo) return;
        if (conta.emailConfirmado !== false) setEmailConfirmado(true);
        else setEmail(conta.email);
      })
      .catch(() => { /* o aviso continua; os botões tentam de novo */ });
    return () => { ativo = false; };
  }, [pendente, setEmailConfirmado]);

  if (!pendente) return null;

  async function reenviar() {
    setOcupado(true);
    setMensagem(null);
    try {
      await accountApi.reenviarConfirmacao();
      setMensagem('We sent a new link. Check your inbox and spam folder.');
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : 'Could not resend now.');
    } finally {
      setOcupado(false);
    }
  }

  async function jaConfirmei() {
    setOcupado(true);
    setMensagem(null);
    try {
      const conta = await accountApi.get();
      if (conta.emailConfirmado !== false) setEmailConfirmado(true);
      else setMensagem('We haven\'t received confirmation yet. Open the link we sent by email.');
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : 'Could not check now.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="aviso-confirmar-email" role="status">
      <p>
        <strong>Verify your email.</strong>{' '}
        We sent a link to {email ? <strong>{email}</strong> : 'your email'}. You can browse before verifying, but you cannot start practice or create assessments.
      </p>
      <div className="aviso-confirmar-email-acoes">
        <button type="button" onClick={reenviar} disabled={ocupado}>Resend email</button>
        <button type="button" className="botao-secundario" onClick={jaConfirmei} disabled={ocupado}>
          I've verified my email
        </button>
      </div>
      {mensagem && <p className="aviso-confirmar-email-msg" aria-live="polite">{mensagem}</p>}
    </div>
  );
}
