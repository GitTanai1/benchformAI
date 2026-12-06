import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { companyApi } from '../api/companyApi';
import { CampoErro } from '../components/CampoErro';
import { ErroCarga } from '../components/ErroCarga';
import { Carregando } from '../components/HintServidor';
import { useCompany } from '../hooks/useCompany';
import { papelEmpresaLabel } from '../labels';
import { formatarData, formatarDataHora } from '../lib/datas';
import { FotoUsuario } from '../components/FotoUsuario';
import type { CreatedTeamInvite, PapelEmpresa, TeamInvite, TeamMember } from '../types/interview';

// Validade do convite: quem convida escolhe, de 2 a 7 dias (o backend recusa fora disso).
const OPCOES_VALIDADE = [2, 3, 4, 5, 6, 7];

// Tela "Equipe" do modo empresa (/empresa/equipe). Todo membro vê a equipe e os
// convites pendentes; só ADMIN convida, cancela convite, promove/rebaixa e remove.
export function TeamPage() {
  const { company, carregando, semEmpresa, erro: erroEmpresa, recarregar } = useCompany();
  const [membros, setMembros] = useState<TeamMember[]>([]);
  const [convites, setConvites] = useState<TeamInvite[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregarEquipe = useCallback(async () => {
    setErroCarga(null);
    try {
      const [listaMembros, listaConvites] = await Promise.all([companyApi.members(), companyApi.invites()]);
      setMembros(listaMembros);
      setConvites(listaConvites);
    } catch (err) {
      setErroCarga(err instanceof Error ? err.message : 'Error loading team');
    }
  }, []);

  useEffect(() => {
    if (company) void carregarEquipe();
  }, [company, carregarEquipe]);

  if (carregando) return <div className="equipe-page"><Carregando texto="Loading team..." /></div>;
  // Sem empresa: a home é quem oferece criar uma.
  if (semEmpresa) return <Navigate to="/" replace />;
  if (erroEmpresa) return <div className="equipe-page"><ErroCarga mensagem={erroEmpresa} onTentar={recarregar} /></div>;
  if (!company) return null;
  if (erroCarga) {
    return <div className="equipe-page"><ErroCarga mensagem={erroCarga} onTentar={() => void carregarEquipe()} /></div>;
  }

  const ehAdmin = company.meuPapel === 'ADMIN';

  // Toda ação muda a contagem de membros/convites mostrada no painel e no
  // resumo (e rebaixar a si mesmo muda o meuPapel) — recarrega a lista e a
  // empresa juntas.
  async function atualizarTudo() {
    await Promise.all([carregarEquipe(), recarregar()]);
  }

  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    setErro(null);
    setSucesso(null);
    try {
      await acao();
      await atualizarTudo();
      setSucesso(mensagem);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Unable to complete action');
    }
  }

  function alterarPapel(membro: TeamMember, papel: PapelEmpresa) {
    void executar(() => companyApi.changeRole(membro.id, papel), 'Changed paper.');
  }

  function remover(membro: TeamMember) {
    if (!window.confirm(`Remove ${membro.nome} from the team? Her account still exists, but without access to the company.`)) return;
    void executar(() => companyApi.removeMember(membro.id), 'Member removed.');
  }

  function cancelarConvite(convite: TeamInvite) {
    if (!window.confirm(`Cancel the invitation of ${convite.email}? The link stops working.`)) return;
    void executar(() => companyApi.cancelInvite(convite.id), 'Invitation cancelled.');
  }

  return (
    <div className="equipe-page">
      <header className="equipe-cabecalho">
        <p className="painel-sobretitulo">{company.nome}</p>
        <h1>Team of recruiters</h1>
        <p className="painel-texto">
          {ehAdmin
            ? 'As administrator, you invite recruiters, define who also manages the company and removes members.'
            : 'Only administrators invite and manage the team. Talk to one of them if you need any change.'}
        </p>
      </header>

      {erro && <p className="erro" role="alert">{erro}</p>}
      {sucesso && <p className="aviso-sucesso" role="status">{sucesso}</p>}

      {ehAdmin && <ConvidarRecrutador onConvidado={atualizarTudo} />}

      <section className="painel-card">
        <h2>Members ({membros.length})</h2>
        <ul className="lista-equipe">
          {membros.map(membro => (
            <li key={membro.id} className="item-equipe">
              <FotoUsuario fotoId={membro.fotoId} nome={membro.nome} />
              <div className="item-equipe-info">
                <span className="item-equipe-nome">
                  {membro.nome}
                  {membro.voce && <span className="tag-voce">you</span>}
                </span>
                <span className="item-equipe-detalhe">{membro.email} · since {formatarData(membro.criadoEm)}</span>
              </div>
              <span className={membro.papel === 'ADMIN' ? 'tag-papel tag-admin' : 'tag-papel'}>
                {papelEmpresaLabel[membro.papel]}
              </span>
              {ehAdmin && (
                <div className="item-equipe-acoes">
                  {membro.papel === 'RECRUTADOR' ? (
                    <button type="button" className="botao-secundario" onClick={() => alterarPapel(membro, 'ADMIN')}>
                      Make administrator
                    </button>
                  ) : (
                    <button type="button" className="botao-secundario" onClick={() => alterarPapel(membro, 'RECRUTADOR')}>
                      {membro.voce ? 'Quit being an administrator' : 'Make recruiter'}
                    </button>
                  )}
                  {!membro.voce && (
                    <button type="button" className="botao-perigo" onClick={() => remover(membro)}>
                      Remove
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="painel-card">
        <h2>Invitations pending ({convites.length})</h2>
        {convites.length === 0 ? (
          <p className="painel-texto">No invitation waiting for an answer.</p>
        ) : (
          <ul className="lista-equipe">
            {convites.map(convite => (
              <li key={convite.id} className="item-equipe">
                <div className="item-equipe-info">
                  <span className="item-equipe-nome">{convite.email}</span>
                  <span className="item-equipe-detalhe">
                    {convite.convidadoPor ? `Invited by ${convite.convidadoPor} · ` : ''}
                    it's up to {formatarDataHora(convite.expiraEm)}
                  </span>
                </div>
                {ehAdmin && (
                  <div className="item-equipe-acoes">
                    <button type="button" className="botao-perigo" onClick={() => cancelarConvite(convite)}>
                      Cancel invitation
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// Formulário de convite + o resultado: o link (único momento em que ele
// aparece — o servidor só guarda o hash) e se o email foi enviado.
function ConvidarRecrutador({ onConvidado }: { onConvidado: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [validadeDias, setValidadeDias] = useState(3);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [criado, setCriado] = useState<CreatedTeamInvite | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erroEmail, setErroEmail] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCriado(null);
    setCopiado(false);
    setEnviando(true);
    try {
      setCriado(await companyApi.invite(email.trim(), validadeDias));
      setEmail('');
      await onConvidado();
    } catch (err) {
      if (err instanceof ApiError && err.status < 500) setErroEmail(err.message);
      else setErro(err instanceof Error ? err.message : 'Error creating invitation');
    } finally {
      setEnviando(false);
    }
  }

  async function copiar() {
    if (!criado) return;
    try {
      await navigator.clipboard.writeText(criado.link);
      setCopiado(true);
    } catch {
      // Sem permissão de clipboard: o campo fica selecionável pra copiar à mão.
      setErro('Could not copy automatically. Select link and copy.');
    }
  }

  return (
    <section className="painel-card convidar-card">
      <h2>Invite recruiter</h2>
      <form className="convidar-form" onSubmit={handleSubmit}>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <label>
          Recruiter's email
          <input
            type="email"
            value={email}
            onChange={e => { setEmail(e.target.value); setErroEmail(null); }}
            aria-invalid={Boolean(erroEmail)}
            required
          />
          <CampoErro mensagem={erroEmail} />
        </label>
        <label>
          Validity of the invitation
          <select value={validadeDias} onChange={e => setValidadeDias(Number(e.target.value))}>
            {OPCOES_VALIDADE.map(dias => (
              <option key={dias} value={dias}>{dias} days</option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={enviando}>
          {enviando ? 'Creating an invitation...' : 'Send invitation'}
        </button>
      </form>

      {criado && (
        <div className="convite-criado" role="status">
          <p>
            {criado.emailEnviado
              ? <>We sent the invitation to <strong>{criado.convite.email}</strong>. You can also send the link down by another channel.</>
              : <>Invitation created for <strong>{criado.convite.email}</strong>. Email delivery is unavailable. Copy the link to share it directly.</>}
          </p>
          <div className="convite-link">
            <input type="text" readOnly value={criado.link} aria-label="Invitation link" onFocus={e => e.target.select()} />
            <button type="button" onClick={copiar}>{copiado ? 'Copied!' : 'Copy link'}</button>
          </div>
          <p className="convite-validade">
            Valid until {formatarDataHora(criado.convite.expiraEm)}. This link only appears now: if you lose, cancel and invite again.
          </p>
        </div>
      )}
    </section>
  );
}
