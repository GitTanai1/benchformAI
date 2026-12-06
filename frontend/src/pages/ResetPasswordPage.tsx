import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { HintServidor } from '../components/HintServidor';
import { CampoErro } from '../components/CampoErro';
import { PasswordInput } from '../components/PasswordInput';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [erroConfirmacao, setErroConfirmacao] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [concluido, setConcluido] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    if (senha !== confirmarSenha) {
      setErroConfirmacao('Passwords don\'t match.');
      return;
    }

    setCarregando(true);
    try {
      await authApi.resetPassword(token, senha);
      setConcluido(true);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error resetting password');
    } finally {
      setCarregando(false);
    }
  }

  if (!token) {
    return (
      <div className="auth-page">
        <form className="auth-form" onSubmit={e => e.preventDefault()}>
          <h1>Reset Password</h1>
          <p className="erro" role="alert">Invalid link — missing recovery token.</p>
          <p className="auth-switch">
            <Link to="/esqueci-senha">Ask for a new link</Link>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Reset Password</h1>

        {concluido ? (
          <>
            <p className="aviso" role="status">Password reset successfully. You can now sign in with your new password.</p>
            <p className="auth-switch">
              <Link to="/login">Go to sign-in</Link>
            </p>
          </>
        ) : (
          <>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <p className="auth-intro">Choose a new password for your account.</p>
            <label>
              New Password
              <PasswordInput
                value={senha}
                onChange={e => setSenha(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <label>
              Confirm new password
              <PasswordInput
                value={confirmarSenha}
                onChange={e => { setConfirmarSenha(e.target.value); setErroConfirmacao(null); }}
              aria-invalid={Boolean(erroConfirmacao)}
                autoComplete="new-password"
                minLength={6}
                required
              />
              <CampoErro mensagem={erroConfirmacao} />
            </label>
            <button type="submit" disabled={carregando}>
              {carregando ? 'Saving...' : 'Save New Password'}
            </button>
            <HintServidor ativo={carregando} />
            <p className="auth-switch">
              <Link to="/login">Back to login</Link>
            </p>
          </>
        )}
      </form>
    </div>
  );
}
