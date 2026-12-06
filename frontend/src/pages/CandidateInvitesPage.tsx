import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { interviewApi } from '../api/interviewApi';
import { ComoFuncionaTeste } from '../components/ComoFuncionaTeste';
import { ConviteDescricoes } from '../components/ConviteDescricoes';
import { ErroCarga } from '../components/ErroCarga';
import { LogoEmpresa } from '../components/LogoEmpresa';
import { Carregando } from '../components/HintServidor';
import { nivelLabel } from '../labels';
import { formatarData } from '../lib/datas';
import { duracaoEstimada } from '../lib/duracao';
import { prazoCurto, prazoLabel } from '../lib/prazos';
import { propsMarca } from '../lib/cor';
import type { CandidateAssessmentInvite } from '../types/interview';

// Ainda dá pra agir: convite pendente, ou teste começado e não terminado.
export function conviteEmAberto(c: CandidateAssessmentInvite) {
  return c.interviewId ? c.interviewStatus === 'EM_ANDAMENTO' : c.status === 'PENDENTE';
}

// Venceu ou foi cancelado sem o candidato ter começado.
function conviteVencido(c: CandidateAssessmentInvite) {
  return !c.interviewId && c.status !== 'PENDENTE';
}

// Em aberto: primeiro os já começados (não vencem mais), depois os pendentes
// do prazo mais próximo ao mais distante.
function ordemEmAberto(a: CandidateAssessmentInvite, b: CandidateAssessmentInvite) {
  if (Boolean(a.interviewId) !== Boolean(b.interviewId)) return a.interviewId ? -1 : 1;
  if (a.interviewId) return 0;
  return new Date(a.expiraEm).getTime() - new Date(b.expiraEm).getTime();
}

function motivoVencido(c: CandidateAssessmentInvite) {
  if (c.status === 'CANCELADO') {
    return c.canceladoEm ? `Canceled by the company on ${formatarData(c.canceladoEm)}` : 'Cancelled by the company';
  }
  if (new Date(c.expiraEm).getTime() <= Date.now()) return `Expired on ${formatarData(c.expiraEm)}`;
  return 'The company closed this test';
}

function Progresso({ convite }: { convite: CandidateAssessmentInvite }) {
  const respondidas = convite.perguntasRespondidas ?? 0;
  const total = convite.totalPerguntas;
  return (
    <div className="convite-andamento">
      <span className="historico-progress-track" aria-hidden="true">
        <span className="historico-progress-fill" style={{ width: `${Math.min(100, (respondidas / total) * 100)}%` }} />
      </span>
      <span className="historico-progresso">
        {respondidas} of {total} answered
        {convite.iniciadoEm && ` · started on ${formatarData(convite.iniciadoEm)}`}
        {' · '}no deadline to finish
      </span>
    </div>
  );
}

// Aba "Convites" do candidato (/convites): os testes para os quais empresas o
// convidaram, com a descrição da empresa e da vaga. Em aberto primeiro
// (começar/continuar), depois os já feitos — o resultado fica com a empresa —
// e, recolhidos no fim, os que venceram ou foram cancelados sem começar.
export function CandidateInvitesPage() {
  const navigate = useNavigate();
  const [convites, setConvites] = useState<CandidateAssessmentInvite[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [comecandoId, setComecandoId] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    setErro(null);
    interviewApi.assessmentInvites()
      .then(setConvites)
      .catch(err => setErro(err instanceof Error ? err.message : 'Error loading invitations'));
  }, [tentativa]);

  async function comecar(convite: CandidateAssessmentInvite) {
    setErro(null);
    setComecandoId(convite.inviteId);
    try {
      const interview = await interviewApi.acceptAssessmentInvite(convite.inviteId);
      navigate(`/interview/${interview.id}`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Unable to start test');
      setComecandoId(null);
    }
  }

  const emAberto = (convites?.filter(conviteEmAberto) ?? []).sort(ordemEmAberto);
  const vencidos = convites?.filter(conviteVencido) ?? [];
  const feitos = convites?.filter(c => !conviteEmAberto(c) && !conviteVencido(c)) ?? [];

  function acao(convite: CandidateAssessmentInvite) {
    if (conviteVencido(convite)) {
      return <span className="historico-status status-abandonada">{convite.status === 'CANCELADO' ? 'Canceled' : 'Expired'}</span>;
    }
    if (!convite.interviewId) {
      return (
        <button type="button" onClick={() => comecar(convite)} disabled={comecandoId !== null}>
          {comecandoId === convite.inviteId ? 'Preparando...' : 'Start assessment'}
        </button>
      );
    }
    if (convite.interviewStatus === 'EM_ANDAMENTO') {
      return (
        <button type="button" onClick={() => navigate(`/interview/${convite.interviewId}`)}>
          Resume assessment
        </button>
      );
    }
    return (
      <span className={`historico-status status-${(convite.interviewStatus ?? 'finalizada').toLowerCase()}`}>
        {convite.interviewStatus === 'ABANDONADA' ? 'Ended' : 'Submitted to the company'}
      </span>
    );
  }

  // O que aconteceu / o que falta, abaixo dos dados do teste.
  function situacao(convite: CandidateAssessmentInvite) {
    if (conviteVencido(convite)) {
      return (
        <p className="convite-situacao">
          {motivoVencido(convite)}If you still want to take the test, ask for a new invitation to the company.
        </p>
      );
    }
    if (!convite.interviewId) {
      const curto = prazoCurto(convite.expiraEm);
      return (
        <p className={curto ? 'convite-situacao convite-prazo-curto' : 'convite-situacao'}>
          Start by: <strong>{prazoLabel(convite.expiraEm)}</strong>
        </p>
      );
    }
    if (convite.interviewStatus === 'EM_ANDAMENTO') return <Progresso convite={convite} />;
    const respondidas = convite.perguntasRespondidas;
    const quando = convite.enviadoEm ? ` on ${formatarData(convite.enviadoEm)}` : '';
    return (
      <p className="convite-situacao">
        {convite.interviewStatus === 'ABANDONADA'
          ? `You ended the assessment${quando}${respondidas != null ? `, with ${respondidas} of ${convite.totalPerguntas} answered` : ''}. The company received your submitted answers.`
          : `Submitted to the company${quando}. The company will review your answers and contact you if there are next steps.`}
      </p>
    );
  }

  function cartao(convite: CandidateAssessmentInvite) {
    return (
      <li key={convite.inviteId} {...propsMarca(conviteVencido(convite) ? null : convite.corMarcaEmpresa, 'painel-card convite-card')}>
        <div className="convite-card-topo">
          <LogoEmpresa logoId={convite.logoEmpresaId} nome={convite.nomeEmpresa} />
          <div className="teste-empresa-info">
            <span className="teste-empresa-nome">{convite.nomeEmpresa}</span>
            <span className="convite-card-titulo">{convite.titulo}</span>
            <span className="historico-progresso">
              {convite.stack} · {nivelLabel[convite.nivel] ?? convite.nivel} · {convite.totalPerguntas} questions · {duracaoEstimada(convite.totalPerguntas)}
            </span>
          </div>
          {acao(convite)}
        </div>
        {situacao(convite)}
        {!conviteVencido(convite) && <ConviteDescricoes convite={convite} />}
      </li>
    );
  }

  return (
    <div className="equipe-page">
      <header className="equipe-cabecalho">
        <p className="painel-sobretitulo">Company assessments</p>
        <h1>Invitations</h1>
        <p className="painel-texto">
          Interviews with the AI that companies have asked you to do. The answers go to the company, which sees the evaluation, and each test can only be done once.
        </p>
        {convites !== null && convites.length > 0 && <ComoFuncionaTeste />}
      </header>

      {erro && convites !== null && <p className="erro" role="alert">{erro}</p>}
      {erro && convites === null && <ErroCarga mensagem={erro} onTentar={() => setTentativa(t => t + 1)} />}
      {convites === null && !erro && <Carregando texto="Loading invitations..." />}

      {convites?.length === 0 && (
        <section className="painel-card painel-em-breve">
          <h2>No invitations yet</h2>
          <p className="painel-texto">
            When a company invites you for a test, it appears here. The invitation also arrives as a link, by email or by the company itself.
          </p>
        </section>
      )}

      {emAberto.length > 0 && (
        <section className="convites-secao">
          <h2>To do ({emAberto.length})</h2>
          <ul className="lista-convites">{emAberto.map(cartao)}</ul>
        </section>
      )}

      {feitos.length > 0 && (
        <section className="convites-secao">
          <h2>Already done ({feitos.length})</h2>
          <ul className="lista-convites">{feitos.map(cartao)}</ul>
        </section>
      )}

      {vencidos.length > 0 && (
        <details className="convites-secao convites-vencidos">
          <summary><h2>Expired ({vencidos.length})</h2></summary>
          <ul className="lista-convites">{vencidos.map(cartao)}</ul>
        </details>
      )}
    </div>
  );
}
