import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { accountApi } from '../api/accountApi';
import { ApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { PasswordInput } from '../components/PasswordInput';
import { ErroCarga } from '../components/ErroCarga';
import { CampoErro } from '../components/CampoErro';
import { FotoUpload } from '../components/FotoUpload';
import { Carregando } from '../components/HintServidor';
import type { AccountDetails } from '../types/interview';
import { papelEmpresaLabel, tipoContaLabel } from '../labels';
import { formatarData } from '../lib/datas';

type Aba = 'detalhes' | 'config';

export function AccountPage() {
  const { updateNome, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [aba, setAba] = useState<Aba>(searchParams.get('tab') === 'config' ? 'config' : 'detalhes');
  const [detalhes, setDetalhes] = useState<AccountDetails | null>(null);
  const [erroCarregar, setErroCarregar] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  // Editar nome
  const [nome, setNome] = useState('');
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [msgNome, setMsgNome] = useState<string | null>(null);
  const [erroNome, setErroNome] = useState<string | null>(null);

  // Trocar senha
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [msgSenha, setMsgSenha] = useState<string | null>(null);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [erroSenhaAtual, setErroSenhaAtual] = useState<string | null>(null);
  const [erroConfirmacao, setErroConfirmacao] = useState<string | null>(null);

  // Excluir conta
  const [confirmaExclusao, setConfirmaExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);

  useEffect(() => {
    setErroCarregar(null);
    accountApi.get()
      .then(d => { setDetalhes(d); setNome(d.nome); })
      .catch(err => setErroCarregar(err instanceof Error ? err.message : 'Error loading account'));
  }, [tentativa]);

  async function salvarNome(e: FormEvent) {
    e.preventDefault();
    setErroNome(null);
    setMsgNome(null);
    setSalvandoNome(true);
    try {
      const atualizado = await accountApi.updateNome(nome.trim());
      setDetalhes(atualizado);
      updateNome(atualizado.nome);
      setMsgNome('Name updated.');
    } catch (err) {
      setErroNome(err instanceof Error ? err.message : 'Error saving name');
    } finally {
      setSalvandoNome(false);
    }
  }

  async function trocarSenha(e: FormEvent) {
    e.preventDefault();
    setErroSenha(null);
    setMsgSenha(null);
    if (novaSenha !== confirmarSenha) {
      setErroConfirmacao('Passwords don\'t match.');
      return;
    }
    setSalvandoSenha(true);
    try {
      await accountApi.changePassword(senhaAtual, novaSenha);
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
      setMsgSenha('Password changed.');
    } catch (err) {
      // O código é o mesmo do login, mas a mensagem de lá fala em "email ou senha".
      if (err instanceof ApiError && err.errorCode === 'AUTH_INVALID_CREDENTIALS') {
        setErroSenhaAtual('Incorrect current password.');
      } else {
        setErroSenha(err instanceof Error ? err.message : 'Error changing password');
      }
    } finally {
      setSalvandoSenha(false);
    }
  }

  async function excluirConta() {
    setErroExcluir(null);
    setExcluindo(true);
    try {
      await accountApi.remove();
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setErroExcluir(err instanceof Error ? err.message : 'Error deleting account');
      setExcluindo(false);
    }
  }

  if (erroCarregar) {
    return (
      <div className="conta-page">
        <ErroCarga mensagem={erroCarregar} onTentar={() => setTentativa(t => t + 1)} />
        <Link to="/">Back</Link>
      </div>
    );
  }

  if (!detalhes) {
    return <div className="conta-page"><Carregando texto="Loading..." /></div>;
  }

  return (
    <div className="conta-page">
      <h1>My account</h1>

      <div className="conta-abas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'detalhes'}
          className={aba === 'detalhes' ? 'conta-aba ativa' : 'conta-aba'}
          onClick={() => setAba('detalhes')}
        >
          Details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'config'}
          className={aba === 'config' ? 'conta-aba ativa' : 'conta-aba'}
          onClick={() => setAba('config')}
        >
          Settings
        </button>
      </div>

      {aba === 'detalhes' && (
        <section className="conta-secao">
          <dl className="conta-detalhes">
            <div><dt>Name</dt><dd>{detalhes.nome}</dd></div>
            <div><dt>Email</dt><dd>{detalhes.email}</dd></div>
            {/* Candidato tem CPF; recrutador não, e em vez disso vê a empresa e
                o papel nela (os dados da empresa ficam em "Configurações da empresa"). */}
            {detalhes.tipo === 'RECRUTADOR' ? (
              <>
                <div><dt>Company</dt><dd>{detalhes.nomeEmpresa ?? 'No company'}</dd></div>
                {detalhes.papelEmpresa && (
                  <div><dt>Role in the company</dt><dd>{papelEmpresaLabel[detalhes.papelEmpresa]}</dd></div>
                )}
              </>
            ) : (
              <div><dt>CPF</dt><dd>{detalhes.cpfMascarado ?? 'Not reported'}</dd></div>
            )}
            <div><dt>Account type</dt><dd>{tipoContaLabel[detalhes.tipo]}</dd></div>
            <div><dt>Member since</dt><dd>{formatarData(detalhes.criadoEm)}</dd></div>
          </dl>
        </section>
      )}

      {aba === 'config' && (
        <>
          {detalhes.tipo === 'RECRUTADOR' && (
            <section className="conta-secao">
              <h2>Photo</h2>
              <FotoUpload conta={detalhes} onAtualizada={setDetalhes} />
            </section>
          )}

          <section className="conta-secao">
            <h2>Edit Name</h2>
            <form onSubmit={salvarNome}>
              {erroNome && <p className="erro" role="alert">{erroNome}</p>}
              {msgNome && <p className="aviso" role="status">{msgNome}</p>}
              <label>
                Display name
                <input type="text" value={nome} onChange={e => setNome(e.target.value)} required />
              </label>
              <button type="submit" disabled={salvandoNome || !nome.trim() || nome.trim() === detalhes.nome}>
                {salvandoNome ? 'Saving...' : 'Save Name'}
              </button>
            </form>
          </section>

          <section className="conta-secao">
            <h2>Change password</h2>
            <form onSubmit={trocarSenha}>
              {erroSenha && <p className="erro" role="alert">{erroSenha}</p>}
              {msgSenha && <p className="aviso" role="status">{msgSenha}</p>}
              <label>
                Current password
                <PasswordInput
                  value={senhaAtual}
                  onChange={e => { setSenhaAtual(e.target.value); setErroSenhaAtual(null); }}
                  autoComplete="current-password"
                  aria-invalid={Boolean(erroSenhaAtual)}
                  required
                />
                <CampoErro mensagem={erroSenhaAtual} />
              </label>
              <label>
                New Password
                <PasswordInput
                  value={novaSenha}
                  onChange={e => setNovaSenha(e.target.value)}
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
                  autoComplete="new-password"
                  minLength={6}
                  aria-invalid={Boolean(erroConfirmacao)}
                  required
                />
                <CampoErro mensagem={erroConfirmacao} />
              </label>
              <button type="submit" disabled={salvandoSenha}>
                {salvandoSenha ? 'Saving...' : 'Change password'}
              </button>
            </form>
          </section>

          <section className="conta-secao conta-perigo">
            <h2>Delete Account</h2>
            <p>
              It erases your account and <strong>all interviews and curriculum analyses</strong>The action is irreversible.
            </p>
            {erroExcluir && <p className="erro" role="alert">{erroExcluir}</p>}
            <label className="conta-perigo-check">
              <input
                type="checkbox"
                checked={confirmaExclusao}
                onChange={e => setConfirmaExclusao(e.target.checked)}
              />
              I understand that this cannot be undone.
            </label>
            <button
              type="button"
              className="botao-perigo"
              disabled={!confirmaExclusao || excluindo}
              onClick={excluirConta}
            >
              {excluindo ? 'Excluindo...' : 'Delete My Account'}
            </button>
          </section>
        </>
      )}

      <Link to="/" className="nova-entrevista">Back to home</Link>
    </div>
  );
}
