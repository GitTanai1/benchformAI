import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { assessmentApi } from '../api/assessmentApi';
import { ApiError } from '../api/client';
import { CampoErro } from '../components/CampoErro';
import { ErroCarga } from '../components/ErroCarga';
import { Carregando } from '../components/HintServidor';
import { andamentoTesteLabel, conviteTesteStatusLabel, nivelLabel, recomendacaoLabel } from '../labels';
import { formatarData, formatarDataHora } from '../lib/datas';
import { duracaoEstimada } from '../lib/duracao';
import { baixarArquivo, nomeArquivoCsv, resultadosCsv } from '../lib/exportar';
import { situacaoTeste } from './AssessmentsPage';
import type {
  Assessment, AssessmentInvite, AssessmentResult, CreatedAssessmentInvite, Recomendacao,
} from '../types/interview';

// Detalhe do teste (/empresa/testes/:id): dados e perguntas fixas, convite de
// candidatos (email + link), os resultados de quem fez (nota e recomendação,
// com link para o resultado completo) e a lista de convites.
export function AssessmentDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [teste, setTeste] = useState<Assessment | null>(null);
  const [convites, setConvites] = useState<AssessmentInvite[]>([]);
  const [resultados, setResultados] = useState<AssessmentResult[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  // Vem do formulário, depois de criar ou editar o teste.
  const location = useLocation();
  const [sucesso, setSucesso] = useState<string | null>((location.state as { sucesso?: string } | null)?.sucesso ?? null);

  const carregar = useCallback(async () => {
    setErroCarga(null);
    try {
      const [dados, lista, feitos] = await Promise.all([
        assessmentApi.get(id), assessmentApi.invites(id), assessmentApi.results(id),
      ]);
      setTeste(dados);
      setConvites(lista);
      setResultados(feitos);
    } catch (err) {
      setErroCarga(err instanceof Error ? err.message : 'Error loading test');
    }
  }, [id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    setErro(null);
    setSucesso(null);
    try {
      await acao();
      await carregar();
      setSucesso(mensagem);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Unable to complete action');
    }
  }

  function arquivar() {
    if (!window.confirm('File this test? Pending invitations are no longer valid; whoever has already started can still finish.')) return;
    void executar(() => assessmentApi.archive(id), 'Test filed.');
  }

  function cancelarConvite(convite: AssessmentInvite) {
    if (!window.confirm(`Cancel the invitation of ${convite.email}? The link stops working.`)) return;
    void executar(() => assessmentApi.cancelInvite(id, convite.id), 'Invitation cancelled.');
  }

  if (erroCarga) {
    return (
      <div className="equipe-page">
        <ErroCarga mensagem={erroCarga} onTentar={() => void carregar()} />
        <Link to="/empresa/testes">Back to assessments</Link>
      </div>
    );
  }
  if (!teste) return <div className="equipe-page"><Carregando texto="Loading assessment..." /></div>;

  const situacao = situacaoTeste(teste);

  return (
    <div className="equipe-page">
      <header className="equipe-cabecalho testes-cabecalho">
        <div>
          <p className="painel-sobretitulo">Interview assessment</p>
          <h1>{teste.titulo}</h1>
          <p className="painel-texto">
            <span className={situacao.classe}>{situacao.texto}</span>{' '}
            Created on {formatarData(teste.criadoEm)}{teste.criadoPor && ` by ${teste.criadoPor}`} ·
            {teste.aberto ? ' it\'s up to ' : ' was worth it '}{formatarData(teste.expiraEm)}
          </p>
        </div>
        <div className="item-equipe-acoes">
          {teste.editavel && (
            <Link to={`/empresa/testes/${teste.id}/editar`} className="botao-link botao-link-secundario">Edit</Link>
          )}
          {teste.status === 'ATIVO' && (
            <button type="button" className="botao-perigo" onClick={arquivar}>Archive</button>
          )}
        </div>
      </header>

      {erro && <p className="erro" role="alert">{erro}</p>}
      {sucesso && <p className="aviso-sucesso" role="status">{sucesso}</p>}

      <section className="painel-card">
        <h2>How's the test?</h2>
        <dl className="convite-teste-dados">
          <div><dt>Stack</dt><dd>{teste.stack}</dd></div>
          <div><dt>Level</dt><dd>{nivelLabel[teste.nivel] ?? teste.nivel}</dd></div>
          <div><dt>Questions</dt><dd>{teste.totalPerguntas}</dd></div>
          <div><dt>Fixed questions</dt><dd>{teste.perguntasFixas.length}</dd></div>
          <div><dt>Duration</dt><dd>{duracaoEstimada(teste.totalPerguntas)}</dd></div>
        </dl>
        {teste.perguntasFixas.length > 0 ? (
          <>
            <p className="painel-texto">
              These come first, in this order; the AI generates the other {teste.totalPerguntas - teste.perguntasFixas.length}.
            </p>
            <ol className="lista-perguntas-fixas">
              {teste.perguntasFixas.map((pergunta, i) => <li key={i}>{pergunta}</li>)}
            </ol>
          </>
        ) : (
          <p className="painel-texto">No fixed questions: AI generates them all.</p>
        )}
        {teste.descricaoVaga && (
          <details className="descricao-vaga">
            <summary>Job description</summary>
            <p>{teste.descricaoVaga}</p>
          </details>
        )}
        <AvisoConclusao teste={teste} onAlterado={setTeste} />
        {!teste.editavel && teste.aberto && (
          <p className="hint-campo hint-sem-margem">
            One candidate has already started, so the test can no longer be edited.
          </p>
        )}
      </section>

      {teste.aberto ? (
        <ConvidarCandidato assessmentId={teste.id} onConvidado={carregar} />
      ) : (
        <p className="aviso">
          This assessment {teste.status === 'ARQUIVADO' ? 'was archived' : 'expired'} and no longer accepts invitations.
        </p>
      )}

      <ResultadosTeste assessmentId={teste.id} tituloTeste={teste.titulo} resultados={resultados} />

      <section className="painel-card">
        <h2>Invitations ({convites.length})</h2>
        {convites.length === 0 ? (
          <p className="painel-texto">
            No one's been invited yet.{teste.aberto && ' Select "Invite candidate" to send the first invitation.'}
          </p>
        ) : (
          <ul className="lista-equipe">
            {convites.map(convite => (
              <li key={convite.id} className="item-equipe">
                <div className="item-equipe-info">
                  <span className="item-equipe-nome">{convite.email}</span>
                  <span className="item-equipe-detalhe">
                    Invited on {formatarData(convite.criadoEm)}
                    {convite.convidadoPor && ` by ${convite.convidadoPor}`}
                    {convite.aceitoEm && ` · started in ${formatarDataHora(convite.aceitoEm)}`}
                  </span>
                </div>
                <span className={`tag-papel tag-convite-${(convite.interviewStatus ?? convite.status).toLowerCase()}`}>
                  {convite.interviewStatus
                    ? andamentoTesteLabel[convite.interviewStatus]
                    : conviteTesteStatusLabel[convite.status]}
                </span>
                {convite.status === 'PENDENTE' && (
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

type Ordem = 'nota' | 'recentes';
type FiltroRecomendacao = 'TODAS' | Recomendacao | 'SEM_NOTA';

const filtroLabel: Record<FiltroRecomendacao, string> = {
  TODAS: 'Todas',
  APROVADO: recomendacaoLabel.APROVADO,
  APROVADO_COM_RESSALVAS: recomendacaoLabel.APROVADO_COM_RESSALVAS,
  NAO_APROVADO: recomendacaoLabel.NAO_APROVADO,
  SEM_NOTA: 'No note yet',
};

// Maior nota primeiro (sem nota vai para o fim); empate ou "recentes": quem
// começou por último primeiro.
export function ordenarResultados(lista: AssessmentResult[], ordem: Ordem): AssessmentResult[] {
  const porData = (a: AssessmentResult, b: AssessmentResult) => b.iniciadoEm.localeCompare(a.iniciadoEm);
  return [...lista].sort((a, b) => {
    if (ordem === 'nota') {
      const diff = (b.notaGeral ?? -1) - (a.notaGeral ?? -1);
      if (diff !== 0) return diff;
    }
    return porData(a, b);
  });
}

function andamento(r: AssessmentResult): string {
  if (r.status === 'FINALIZADA') {
    return r.finalizadoEm ? `Finished in ${formatarDataHora(r.finalizadoEm)}` : 'Completed';
  }
  const progresso = `${r.perguntasRespondidas} of ${r.totalPerguntas} answered`;
  return r.status === 'ABANDONADA' ? `Withdrew · ${progresso}` : `In progress · ${progresso}`;
}

// Painel de resultados: quem aceitou o convite, com nota e recomendação do
// relatório. Ordena por nota ou data e filtra por recomendação.
// Email a quem criou o teste quando um candidato termina ou desiste (v1.4, item 11). Só
// quem criou liga ou desliga; os colegas veem para quem o aviso vai.
function AvisoConclusao({ teste, onAlterado }: { teste: Assessment; onAlterado: (t: Assessment) => void }) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ligado = teste.avisarConclusao ?? true;

  if (!teste.criadoPorMim) {
    return teste.criadoPor ? (
      <p className="hint-campo hint-sem-margem">
        {ligado
          ? `When a candidate finishes or quits, ${teste.criadoPor} receives an email notice.`
          : `${teste.criadoPor} turned off the email notices for this test.`}
      </p>
    ) : null;
  }

  async function alternar(novo: boolean) {
    setSalvando(true);
    setErro(null);
    try {
      onAlterado(await assessmentApi.avisoConclusao(teste.id, novo));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Couldn\'t save.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="aviso-conclusao">
      <label>
        <input type="checkbox" checked={ligado} disabled={salvando} onChange={e => void alternar(e.target.checked)} />
        Email me when a candidate finishes or withdraws
      </label>
      <p className="hint-campo hint-sem-margem">The email only goes to you, who created the test, with the note (or how many questions you answered, if you gave up) and the result link.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  );
}

// Comparação lado a lado (ver ComparacaoCandidatosPage): de 2 a 4 candidatos.
export const MIN_COMPARAR = 2;
export const MAX_COMPARAR = 4;

function ResultadosTeste({ assessmentId, tituloTeste, resultados }: {
  assessmentId: string;
  tituloTeste: string;
  resultados: AssessmentResult[];
}) {
  const [ordem, setOrdem] = useState<Ordem>('nota');
  const [filtro, setFiltro] = useState<FiltroRecomendacao>('TODAS');
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const navigate = useNavigate();

  function alternar(interviewId: string) {
    setSelecionados(atual => atual.includes(interviewId)
      ? atual.filter(i => i !== interviewId)
      : atual.length < MAX_COMPARAR ? [...atual, interviewId] : atual);
  }

  function comparar() {
    navigate(`/empresa/testes/${assessmentId}/comparar?c=${selecionados.join(',')}`);
  }

  const visiveis = ordenarResultados(resultados, ordem).filter(r =>
    filtro === 'TODAS' || (filtro === 'SEM_NOTA' ? r.recomendacao === null : r.recomendacao === filtro));

  return (
    <section className="painel-card">
      <div className="resultados-cabecalho">
        <h2>Results ({resultados.length})</h2>
        {resultados.length > 0 && (
          <button
            type="button"
            className="botao-secundario"
            onClick={() => baixarArquivo(resultadosCsv(ordenarResultados(resultados, ordem)), nomeArquivoCsv(tituloTeste))}
          >
            Export CSV
          </button>
        )}
      </div>
      {resultados.length === 0 ? (
        <p className="painel-texto">No one's started the test yet.</p>
      ) : (
        <>
          <div className="resultados-filtros">
            <label>
              Sort by
              <select value={ordem} onChange={e => setOrdem(e.target.value as Ordem)}>
                <option value="nota">Highest score</option>
                <option value="recentes">Latest</option>
              </select>
            </label>
            <label>
              Recommendation
              <select value={filtro} onChange={e => setFiltro(e.target.value as FiltroRecomendacao)}>
                {(Object.keys(filtroLabel) as FiltroRecomendacao[]).map(f => (
                  <option key={f} value={f}>{filtroLabel[f]}</option>
                ))}
              </select>
            </label>
          </div>

          {visiveis.length === 0 ? (
            <p className="painel-texto">No candidate with that recommendation.</p>
          ) : (
            <ul className="lista-equipe">
              {visiveis.map(r => (
                <li key={r.interviewId} className="item-equipe">
                  <input
                    type="checkbox"
                    className="resultado-selecao"
                    checked={selecionados.includes(r.interviewId)}
                    disabled={!selecionados.includes(r.interviewId) && selecionados.length >= MAX_COMPARAR}
                    onChange={() => alternar(r.interviewId)}
                    aria-label={`Select ${r.nome} to compare`}
                  />
                  <div className="item-equipe-info">
                    <span className="item-equipe-nome">{r.nome}</span>
                    <span className="item-equipe-detalhe">{r.email} · {andamento(r)}</span>
                    {!!r.respostasComAlerta && (
                      <span className="item-equipe-detalhe integridade-alerta-texto">
                        ⚠ {r.respostasComAlerta === 1 ? '1 answer' : `${r.respostasComAlerta} answers`} with a paste alert
                      </span>
                    )}
                  </div>
                  {r.notaGeral !== null && r.recomendacao ? (
                    <span className="resultado-nota">
                      <strong>{r.notaGeral}</strong>/10
                      <span className={`tag-papel tag-recomendacao-${r.recomendacao.toLowerCase()}`}>
                        {recomendacaoLabel[r.recomendacao]}
                      </span>
                    </span>
                  ) : r.status === 'FINALIZADA' ? (
                    <span className="tag-papel">Report in preparation</span>
                  ) : (
                    <span className={`tag-papel tag-convite-${r.status.toLowerCase()}`}>
                      {andamentoTesteLabel[r.status]}
                    </span>
                  )}
                  <div className="item-equipe-acoes">
                    <Link
                      to={`/empresa/testes/${assessmentId}/candidatos/${r.interviewId}`}
                      className="botao-link botao-link-secundario"
                    >
                      View result
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {resultados.length >= MIN_COMPARAR && (
            <div className="comparar-barra" role="status">
              <span>
                {selecionados.length === 0
                  ? `Mark from ${MIN_COMPARAR} to ${MAX_COMPARAR} candidates to compare side by side.`
                  : `${selecionados.length} selected` +
                    (selecionados.length >= MAX_COMPARAR ? ` (maximum ${MAX_COMPARAR})` : '')}
              </span>
              <div className="comparar-barra-acoes">
                {selecionados.length > 0 && (
                  <button type="button" className="botao-secundario" onClick={() => setSelecionados([])}>
                    Clear
                  </button>
                )}
                <button type="button" onClick={comparar} disabled={selecionados.length < MIN_COMPARAR}>
                  Compare
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// Formulário de convite + o resultado, como o de equipe (TeamPage): o link só
// aparece aqui (o servidor guarda o hash) e o aviso de se o email foi enviado.
function ConvidarCandidato({ assessmentId, onConvidado }: { assessmentId: string; onConvidado: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroEmail, setErroEmail] = useState<string | null>(null);
  const [criado, setCriado] = useState<CreatedAssessmentInvite | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCriado(null);
    setCopiado(false);
    setEnviando(true);
    try {
      setCriado(await assessmentApi.invite(assessmentId, email.trim()));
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
      <h2>Invite candidate</h2>
      <p className="painel-texto">
        The invitation is personal: only the candidate account with this email can take the test once. Those who do not have an account yet create one by the link.
      </p>
      <form className="convidar-form convidar-form-simples" onSubmit={handleSubmit}>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <label>
          Candidate email
          <input
            type="email"
            value={email}
            onChange={e => { setEmail(e.target.value); setErroEmail(null); }}
            aria-invalid={Boolean(erroEmail)}
            required
          />
          <CampoErro mensagem={erroEmail} />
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
              : <>Invitation created for <strong>{criado.convite.email}</strong>. Email sending is not available now — copy the link and send it to WhatsApp, LinkedIn or another channel.</>}
          </p>
          <div className="convite-link">
            <input type="text" readOnly value={criado.link} aria-label="Invitation link" onFocus={e => e.target.select()} />
            <button type="button" onClick={copiar}>{copiado ? 'Copied!' : 'Copy link'}</button>
          </div>
          <p className="convite-validade">
            The link works while the assessment is open. Copy it now; if you lose it, invite the same email again.
          </p>
        </div>
      )}
    </section>
  );
}
