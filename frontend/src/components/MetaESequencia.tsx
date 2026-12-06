import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { interviewApi } from '../api/interviewApi';
import type { Interview, MetaTreino } from '../types/interview';
import { calcularSequencia, daquiAUmAno, hojeLocal, progressoDaMeta } from '../lib/progresso';

// "Seu ritmo" na página inicial do candidato (v1.4, item 8): a sequência de
// dias com treino concluído e a meta (objetivo com data e quantidade de treinos).

const INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function inicialDoDia(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  return INICIAIS[new Date(a, m - 1, d, 12).getDay()];
}

function dataCurta(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d, 12).toLocaleDateString('en-US', { day: '2-digit', month: '2-digit' });
}

function textoPrazo(dias: number): string {
  if (dias > 1) return `${dias} days left`;
  if (dias === 1) return 'it\'s tomorrow';
  if (dias === 0) return 'is today';
  return 'the date has passed';
}

// "em 13 dias", "amanhã", "hoje": a forma curta do prazo, na linha compacta.
function prazoCurto(dias: number): string {
  if (dias > 1) return `in ${dias} days`;
  if (dias === 1) return 'tomorrow';
  if (dias === 0) return 'today';
  return '(the date has passed)';
}

// Uma linha só, para quem ainda não tem sequência nem recorde: o cartão
// completo, com os 7 dias vazios, ocupava muito espaço para dizer "zero".
function RitmoCompacto({ meta, treinos, carregou, onDefinir, onEditar, onRemover }: {
  meta: MetaTreino | null;
  treinos: Interview[];
  carregou: boolean;
  onDefinir: () => void;
  onEditar: () => void;
  onRemover: () => void;
}) {
  const progresso = meta ? progressoDaMeta(meta, treinos) : null;
  return (
    <div className="ritmo-compacto">
      <p>
        <strong>0-day streak</strong>
        {meta && progresso ? (
          <>
            {' · '}{meta.titulo} {prazoCurto(progresso.diasRestantes)}
            {' · '}{progresso.feitos} of {meta.treinosAlvo} practice sessions
          </>
        ) : (
          <> · Complete a practice session to start a streak.</>
        )}
      </p>
      {carregou && <div className="ritmo-acoes">
        {meta ? (
          <>
            <button type="button" className="botao-secundario" onClick={onEditar}>Edit</button>
            <button type="button" className="botao-secundario" onClick={onRemover}>Remove</button>
          </>
        ) : (
          <button type="button" className="botao-secundario" onClick={onDefinir}>Set a goal</button>
        )}
      </div>}
    </div>
  );
}

function SequenciaDias({ treinos }: { treinos: Interview[] }) {
  const { atual, recorde, treinouHoje, semana } = calcularSequencia(treinos);
  const dica = atual === 0
    ? 'Finish a practice today to start a sequel.'
    : treinouHoje
      ? 'Today\'s practice done, come back tomorrow to continue.'
      : 'Complete a practice today to maintain the sequence.';
  return (
    <div className="ritmo-bloco">
      <p className="ritmo-numero">
        <strong>{atual}</strong> {atual === 1 ? 'day in a row' : 'days in a row'}
        {recorde > atual && <span className="ritmo-recorde"> · best streak: {recorde}</span>}
      </p>
      <ol className="ritmo-semana" aria-label="Last 7 days">
        {semana.map(({ dia, treinou }) => (
          <li
            key={dia}
            className={treinou ? 'ritmo-dia ritmo-dia-feito' : 'ritmo-dia'}
            title={`${dataCurta(dia)} : ${treinou ? 'practiced' : 'no practice'}`}
            aria-label={`${dataCurta(dia)} : ${treinou ? 'practiced' : 'no practice'}`}
          >
            {inicialDoDia(dia)}
          </li>
        ))}
      </ol>
      <p className="ritmo-dica">{dica}</p>
    </div>
  );
}

function FormularioMeta({ inicial, onSalvar, onCancelar }: {
  inicial: MetaTreino | null;
  onSalvar: (meta: MetaTreino) => void;
  onCancelar: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [dataAlvo, setDataAlvo] = useState(inicial?.dataAlvo ?? '');
  const [treinosAlvo, setTreinosAlvo] = useState(inicial?.treinosAlvo ?? 5);
  const [lembretes, setLembretes] = useState(inicial?.lembretes ?? true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      onSalvar(await interviewApi.salvarMeta({ titulo: titulo.trim(), dataAlvo, treinosAlvo, lembretes }));
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Could not save target.');
      setSalvando(false);
    }
  }

  return (
    <form className="ritmo-form" onSubmit={enviar}>
      <label>
        Objective
        <input
          value={titulo}
          onChange={e => setTitulo(e.target.value)}
          placeholder="E.g. Acme interview"
          maxLength={120}
          required
        />
      </label>
      <div className="ritmo-form-linha">
        <label>
          Date
          <input type="date" value={dataAlvo} min={hojeLocal()} max={daquiAUmAno()}
            onChange={e => setDataAlvo(e.target.value)} required />
        </label>
        <label>
          Practice sessions by then
          <input type="number" value={treinosAlvo} min={1} max={50}
            onChange={e => setTreinosAlvo(Number(e.target.value))} required />
        </label>
      </div>
      <label className="ritmo-check">
        <input type="checkbox" checked={lembretes} onChange={e => setLembretes(e.target.checked)} />
        Receive email reminders (at most one per day)
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="ritmo-acoes">
        <button type="submit" disabled={salvando}>{salvando ? 'Saving...' : 'Save goal'}</button>
        <button type="button" className="botao-secundario" onClick={onCancelar} disabled={salvando}>Cancel</button>
      </div>
    </form>
  );
}

function MetaAtual({ meta, treinos, onEditar, onRemover }: {
  meta: MetaTreino;
  treinos: Interview[];
  onEditar: () => void;
  onRemover: () => void;
}) {
  const { feitos, diasRestantes, cumprida } = progressoDaMeta(meta, treinos);
  const pct = Math.min(100, Math.round((feitos / meta.treinosAlvo) * 100));
  const passou = diasRestantes < 0;
  const status = cumprida
    ? 'Keep training till the day.'
    : passou
      ? `The date passed with ${feitos} of ${meta.treinosAlvo} trainings. How about a new goal?`
      : `${meta.treinosAlvo - feitos} ${meta.treinosAlvo - feitos === 1 ? 'practice session' : 'practice sessions'} left.`;
  return (
    <div className="ritmo-bloco">
      <p className="ritmo-meta-titulo">
        <strong>{meta.titulo}</strong>
        <span> · {dataCurta(meta.dataAlvo)}, {textoPrazo(diasRestantes)}</span>
      </p>
      <div
        className={`ritmo-barra${cumprida ? ' ritmo-barra-cumprida' : ''}`}
        role="progressbar"
        aria-label="Progress of the goal"
        aria-valuemin={0}
        aria-valuemax={meta.treinosAlvo}
        aria-valuenow={Math.min(feitos, meta.treinosAlvo)}
      >
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="ritmo-dica">
        <strong>{feitos} of {meta.treinosAlvo}</strong> practice sessions completed. {status}
      </p>
      <p className="ritmo-dica">Email reminders {meta.lembretes ? 'on' : 'off'}.</p>
      <div className="ritmo-acoes">
        <button type="button" className="botao-secundario" onClick={onEditar}>Edit</button>
        <button type="button" className="botao-secundario" onClick={onRemover}>
          {passou || cumprida ? 'End goal' : 'Remove'}
        </button>
      </div>
    </div>
  );
}

export function MetaESequencia({ treinos }: { treinos: Interview[] }) {
  const [meta, setMeta] = useState<MetaTreino | null>(null);
  const [carregou, setCarregou] = useState(false);
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    interviewApi.meta()
      .then(setMeta)
      // Sem a meta, o bloco mostra só a sequência e o convite para criar.
      .catch(() => {})
      .finally(() => setCarregou(true));
  }, []);

  async function remover() {
    setErro(null);
    try {
      await interviewApi.removerMeta();
      setMeta(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Could not end the goal.');
    }
  }

  const { atual, recorde } = calcularSequencia(treinos);
  // Enquanto a meta carrega, a linha já aparece (sem os botões), para não pular
  // do cartão completo para o compacto.
  if (!editando && atual === 0 && recorde === 0) {
    return (
      <section className="ritmo ritmo-enxuto" aria-labelledby="ritmo-titulo">
        <h2 id="ritmo-titulo">Your practice streak</h2>
        <RitmoCompacto
          meta={meta}
          treinos={treinos}
          carregou={carregou}
          onDefinir={() => setEditando(true)}
          onEditar={() => setEditando(true)}
          onRemover={remover}
        />
        {erro && <p className="erro" role="alert">{erro}</p>}
      </section>
    );
  }

  return (
    <section className="ritmo" aria-labelledby="ritmo-titulo">
      <h2 id="ritmo-titulo">Your practice streak</h2>
      <div className="ritmo-grade">
        <SequenciaDias treinos={treinos} />
        {editando ? (
          <FormularioMeta
            inicial={meta}
            onSalvar={nova => { setMeta(nova); setEditando(false); }}
            onCancelar={() => setEditando(false)}
          />
        ) : meta ? (
          <MetaAtual meta={meta} treinos={treinos} onEditar={() => setEditando(true)} onRemover={remover} />
        ) : carregou ? (
          <div className="ritmo-bloco">
            <p className="ritmo-dica">
              Set up a training goal to date and follow it here.
            </p>
            <div className="ritmo-acoes">
              <button type="button" onClick={() => setEditando(true)}>Set a goal</button>
            </div>
          </div>
        ) : null}
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  );
}
