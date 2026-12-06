import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { HintServidor } from '../components/HintServidor';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      await authApi.forgotPassword(email);
      // O backend responde 200 mesmo se o email não existir (não revela isso),
      // então a mensagem de sucesso é sempre a mesma.
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error sending email');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Reset password</h1>

        {enviado ? (
          <>
            <p className="aviso" role="status">
              If this email is registered, we sent a link to reset your password. Check your inbox and spam folder.
            </p>
            <p className="auth-switch">
              <Link to="/login">Back to login</Link>
            </p>
          </>
        ) : (
          <>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <p className="auth-intro">
              Please enter your account email and we will send you a link to create a new password.
            </p>
            <label>
              Email
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <button type="submit" disabled={carregando}>
              {carregando ? 'Sending...' : 'Send Recovery Link'}
            </button>
            <HintServidor ativo={carregando} />
            <p className="auth-switch">
              Remember your password? <Link to="/login">Sign in</Link>
            </p>
          </>
        )}
      </form>
    </div>
  );
}
