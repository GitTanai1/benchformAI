import { nivelLabel } from '../labels';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { interviewApi } from '../api/interviewApi';
import { ErroCarga } from '../components/ErroCarga';
import { EvolucaoNotas } from '../components/EvolucaoNotas';
import { PontosFracosRecorrentes } from '../components/PontosFracosRecorrentes';
import { MetaESequencia } from '../components/MetaESequencia';
import { Carregando, HintServidor } from '../components/HintServidor';
import { conviteEmAberto } from './CandidateInvitesPage';
import type { Interview, TipoEntrevista } from '../types/interview';

const statusLabel: Record<Interview['status'], string> = {
  EM_ANDAMENTO: 'In progress',
  FINALIZADA: 'Finalizada',
  ABANDONADA: 'Abandonada',
};

const TIPOS: { valor: TipoEntrevista; titulo: string; descricao: string }[] = [
  { valor: 'TECNICA', titulo: 'Technical', descricao: 'Questions about the technology you use.' },
  {
    valor: 'COMPORTAMENTAL',
    titulo: 'Behavioral',
    descricao: '"Tell a situation where..." with feedback from the STAR method.',
  },
];

// Estado vazio de "Treinos anteriores": os 3 passos de um treino.
function ComoFunciona() {
  return (
    <div className="como-funciona-treino">
      <p className="como-funciona-treino-titulo">How it works</p>
      <ol>
        <li><span><strong>Choose the type and stack</strong> in New interview.</span></li>
        <li><span><strong>Answer the questions</strong> by typing or speaking.</span></li>
        <li><span><strong>Get feedback</strong> and track your progress here.</span></li>
      </ol>
    </div>
  );
}

export function HomePage() {
  const [tipo, setTipo] = useState<TipoEntrevista>('TECNICA');
  const [stack, setStack] = useState('');
  const [nivel, setNivel] = useState('junior');
  const [totalPerguntas, setTotalPerguntas] = useState(8);
  const [descricaoVaga, setDescricaoVaga] = useState('');
  const [curriculo, setCurriculo] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [etapaCriacao, setEtapaCriacao] = useState<'interview' | 'curriculo' | null>(null);

  const [historico, setHistorico] = useState<Interview[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(true);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);
  const [tentativaHistorico, setTentativaHistorico] = useState(0);
  const [convitesEmAberto, setConvitesEmAberto] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    setErroHistorico(null);
    setCarregandoHistorico(true);
    interviewApi.history()
      // Testes de empresa ficam na aba Convites; aqui só os treinos.
      .then(lista => setHistorico(lista.filter(i => i.origem !== 'CONVITE')))
      // Falha aqui não bloqueia o formulário, mas não pode parecer lista vazia.
      .catch(err => setErroHistorico(err instanceof Error ? err.message : 'Error loading workouts'))
      .finally(() => setCarregandoHistorico(false));
  }, [tentativaHistorico]);

  useEffect(() => {
    interviewApi.assessmentInvites()
      .then(lista => setConvitesEmAberto(lista.filter(conviteEmAberto).length))
      .catch(() => { /* sem a lista, o aviso só não aparece */ });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCriando(true);
    setEtapaCriacao('interview');
    try {
      const interview = await interviewApi.start(
        stack.trim(), nivel, totalPerguntas, descricaoVaga.trim() || null, null, tipo);

      if (curriculo) {
        setEtapaCriacao('curriculo');
        // Falha no upload do currículo não deve travar a entrevista — é um
        // extra opcional, o candidato pode simplesmente seguir sem ele.
        await interviewApi.uploadResume(interview.id, curriculo).catch(() => {});
      }

      navigate(`/interview/${interview.id}`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error opening interview');
      setCriando(false);
      setEtapaCriacao(null);
    }
  }

  return (
    <div className="home-page">
      {convitesEmAberto > 0 && (
        <Link to="/convites" className="aviso-convites">
          <span>
            <strong>{convitesEmAberto === 1 ? 'You have one invitation' : `You have ${convitesEmAberto} invitations`}</strong>
            {' '}from company to do.
          </span>
          <span className="aviso-convites-acao">View invitations →</span>
        </Link>
      )}

      {!carregandoHistorico && !erroHistorico && <MetaESequencia treinos={historico} />}

      <section className="start-interview">
        <h1>New interview</h1>
        <form onSubmit={handleSubmit}>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <fieldset className="tipo-treino">
            <legend>Type of interview</legend>
            {TIPOS.map(opcao => (
              <label key={opcao.valor} className="tipo-treino-opcao">
                <input
                  type="radio"
                  name="tipo"
                  value={opcao.valor}
                  checked={tipo === opcao.valor}
                  onChange={() => setTipo(opcao.valor)}
                />
                <span className="tipo-treino-titulo">{opcao.titulo}</span>
                <span className="tipo-treino-descricao">{opcao.descricao}</span>
              </label>
            ))}
          </fieldset>
          <div className="form-linha form-linha-stack">
            <label>
              {tipo === 'COMPORTAMENTAL' ? 'Position or area' : 'Stack'}
              {tipo === 'COMPORTAMENTAL' && (
                <span className="curriculo-hint">
                  Count real situations in Situation, Task, Action and Result. The AI says which part was clear, weak or missing.
                </span>
              )}
              <input
                type="text"
                value={stack}
                onChange={e => setStack(e.target.value)}
                placeholder={tipo === 'COMPORTAMENTAL'
                  ? 'Ex: Developer back-end, Data Analyst...'
                  : 'Ex: Java, React, Python...'}
                required
              />
            </label>
            <label>
              Level
              <select value={nivel} onChange={e => setNivel(e.target.value)}>
                <option value="junior">Junior</option>
                <option value="pleno">Mid-level</option>
                <option value="senior">Senior</option>
              </select>
            </label>
          </div>
          <label>
            Number of questions ({totalPerguntas})
            <input
              type="range"
              min={5}
              max={15}
              value={totalPerguntas}
              onChange={e => setTotalPerguntas(Number(e.target.value))}
            />
          </label>
          <div className="form-linha form-linha-extras">
            <label>
              Job description (optional)
              <span className="curriculo-hint">
                Use the job description to guide the questions and compare your résumé to the role.
              </span>
              <textarea
                value={descricaoVaga}
                onChange={e => setDescricaoVaga(e.target.value)}
                placeholder="Here are the requirements of the vacancy..."
                rows={4}
              />
            </label>
            <label>
              Résumé (PDF, optional)
              <span className="curriculo-hint">
                The AI reads your resume and adjusts the questions to confirm what was declared
              </span>
              <input
                type="file"
                accept="application/pdf"
                onChange={e => setCurriculo(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <button type="submit" disabled={criando}>
            {etapaCriacao === 'curriculo' ? 'Analyzing resume...' : criando ? 'Iniciando...' : 'Start interview'}
          </button>
          <HintServidor ativo={etapaCriacao === 'interview'} />
        </form>
        <p className="start-interview-alt">
          Only looking for résumé feedback? <Link to="/curriculo">Review your résumé without an interview</Link>
        </p>
      </section>

      <section className="historico home-lateral">
        <h2>Previous practice</h2>
        {carregandoHistorico && <Carregando texto="Loading..." />}
        {erroHistorico && (
          <ErroCarga mensagem={erroHistorico} onTentar={() => setTentativaHistorico(t => t + 1)} />
        )}
        {!carregandoHistorico && !erroHistorico && historico.length === 0 && <ComoFunciona />}
        {!carregandoHistorico && !erroHistorico && (
          <>
            <EvolucaoNotas treinos={historico} onAbrir={id => navigate(`/interview/${id}/report`)} />
            <PontosFracosRecorrentes treinos={historico} onComecar={id => navigate(`/interview/${id}`)} />
          </>
        )}
        <ul className="historico-lista">
          {historico.map(interview => (
            <li key={interview.id}>
              <button
                className="historico-item"
                disabled={interview.status === 'ABANDONADA'}
                onClick={() =>
                  navigate(
                    interview.status === 'FINALIZADA'
                      ? `/interview/${interview.id}/report`
                      : `/interview/${interview.id}`
                  )
                }
              >
                <span className="historico-item-row">
                  <span className="historico-stack">
                    {interview.stack} · {nivelLabel[interview.nivel] ?? interview.nivel}
                    {interview.tipo === 'COMPORTAMENTAL' && <span className="historico-tipo">Behavioral</span>}
                  </span>
                  <span className={`historico-status status-${interview.status.toLowerCase()}`}>
                    {statusLabel[interview.status]}
                  </span>
                </span>
                <span className="historico-progress-track">
                  <span
                    className="historico-progress-fill"
                    style={{ width: `${(interview.perguntasRespondidas / interview.totalPerguntas) * 100}%` }}
                  />
                </span>
                <span className="historico-item-row">
                  <span className="historico-progresso">
                    {interview.perguntasRespondidas}/{interview.totalPerguntas} questions
                  </span>
                  {interview.notaGeral != null ? (
                    <span className="historico-nota">Score {interview.notaGeral}/10</span>
                  ) : interview.status === 'FINALIZADA' && (
                    <span className="historico-progresso">Open the report to see the note</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
