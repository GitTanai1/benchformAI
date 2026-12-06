import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import { HintServidor } from '../components/HintServidor';
import { PasswordInput } from '../components/PasswordInput';
import { destinoSeguro } from '../lib/redirect';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const { isAuthenticated, login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  // ?voltar= : quem veio do link de um teste volta pra ele depois de entrar.
  const [searchParams] = useSearchParams();
  const voltar = destinoSeguro(searchParams.get('voltar'));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    clearSessionExpired();
    setCarregando(true);
    try {
      const { token, nome, tipo, emailConfirmado } = await authApi.login(email, senha);
      login(token, nome, tipo, emailConfirmado);
      navigate(voltar ?? '/');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error entering');
    } finally {
      setCarregando(false);
    }
  }

  // Já logado: o login não faz sentido e mostraria o topo com a conta atual
  // por cima de um formulário vazio.
  if (isAuthenticated) return <Navigate to={voltar ?? '/'} replace />;

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Sign in</h1>
        {sessionExpired && !erro && (
          <p className="aviso" role="status">Your session has expired. Log in again.</p>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <label>
          Email
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <PasswordInput
            value={senha}
            onChange={e => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" disabled={carregando}>
          {carregando ? 'Signing in...' : 'Sign in'}
        </button>
        <p className="auth-switch">
          <Link to="/esqueci-senha">Forgot your password?</Link>
        </p>
        <HintServidor ativo={carregando} />
        <p className="auth-switch">
          Don't have an account? <Link to={voltar ? `/register?voltar=${encodeURIComponent(voltar)}` : '/register'}>Sign up</Link>
        </p>
      </form>
    </div>
  );
}
