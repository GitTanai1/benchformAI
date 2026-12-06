import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { assessmentApi } from '../api/assessmentApi';
import { ErroCarga } from '../components/ErroCarga';
import { andamentoTesteLabel, nivelLabel, nivelPercebidoLabel, recomendacaoLabel } from '../labels';
import { mediaPorTopico, topicosEmComum } from '../lib/exportar';
import { formatarSegundos, resumirIntegridade } from '../lib/integridade';
import type { CandidateResult } from '../types/interview';
import { MAX_COMPARAR, MIN_COMPARAR } from './AssessmentDetailPage';

// Comparação lado a lado de 2 a 4 candidatos de um teste
// (/empresa/testes/:id/comparar?c=<interviewId>,<interviewId>...). Busca o
// resultado completo de cada um (o mesmo da página do candidato). As perguntas
// são geradas pela IA para cada candidato, então a comparação por tópico mostra
// "—" quando um candidato não teve aquele tópico.

const fmt1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

function Lista({ itens }: { itens: string[] }) {
  if (itens.length === 0) return <span className="comparacao-vazio">—</span>;
  return <ul>{itens.map((i, idx) => <li key={idx}>{i}</li>)}</ul>;
}

function textoIntegridade(r: CandidateResult): string {
  const resumo = resumirIntegridade(r.transcricao);
  if (!resumo) return 'Not measured';
  if (resumo.comAlerta === 0) return 'No alerts';
  const partes = [
    resumo.colagens > 0 ? `${resumo.colagens} paste attempt${resumo.colagens === 1 ? '' : 's'}` : null,
    resumo.saidas > 0 ? `${resumo.saidas} tab switch${resumo.saidas === 1 ? '' : 's'} (${formatarSegundos(resumo.segundosFora)})` : null,
  ].filter(Boolean);
  return `⚠ ${partes.join(', ')}`;
}

export function ComparacaoCandidatosPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const ids = [...new Set((params.get('c') ?? '').split(',').filter(Boolean))].slice(0, MAX_COMPARAR);
  const chave = ids.join(',');
  const [dados, setDados] = useState<CandidateResult[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (ids.length < MIN_COMPARAR) return;
    setErro(null);
    setDados(null);
    Promise.all(ids.map(interviewId => assessmentApi.result(id, interviewId)))
      .then(setDados)
      .catch(err => setErro(err instanceof Error ? err.message : 'Error loading candidates'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, chave, tentativa]);

  const voltar = <Link to={`/empresa/testes/${id}`}>Back to assessment</Link>;

  if (ids.length < MIN_COMPARAR) {
    return (
      <div className="report-page">
        <p className="aviso">Select {MIN_COMPARAR} to {MAX_COMPARAR} candidates from the results to compare.</p>
        {voltar}
      </div>
    );
  }
  if (erro) {
    return (
      <div className="report-page">
        <ErroCarga mensagem={erro} onTentar={() => setTentativa(t => t + 1)} />
        {voltar}
      </div>
    );
  }
  // A primeira abertura de quem terminou pode gerar o relatório (alguns segundos).
  if (!dados) return <div className="report-page"><p>Loading candidates...</p></div>;

  const topicos = topicosEmComum(dados);
  const medias = dados.map(mediaPorTopico);
  const primeiro = dados[0];
  const linha = (rotulo: string, render: (r: CandidateResult, i: number) => ReactNode) => (
    <tr>
      <th scope="row">{rotulo}</th>
      {dados.map((r, i) => <td key={r.resumo.interviewId}>{render(r, i)}</td>)}
    </tr>
  );

  return (
    <div className="report-page comparacao-page">
      <p className="painel-sobretitulo">
        {primeiro.tituloTeste} · {primeiro.stack} · {nivelLabel[primeiro.nivel] ?? primeiro.nivel}
      </p>
      <h1>Compare candidates</h1>

      <div className="comparacao-tabela-wrapper">
        <table className="comparacao-tabela">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Criteria</span></th>
              {dados.map(r => (
                <th scope="col" key={r.resumo.interviewId}>
                  <Link to={`/empresa/testes/${id}/candidatos/${r.resumo.interviewId}`}>{r.resumo.nome}</Link>
                  <span className="comparacao-email">{r.resumo.email}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linha('Situation', r => `${andamentoTesteLabel[r.resumo.status]} · ${r.resumo.perguntasRespondidas} of ${r.resumo.totalPerguntas}`)}
            {linha('Score', r => r.relatorio ? <strong className="comparacao-nota">{r.relatorio.notaGeral}/10</strong> : '—')}
            {linha('Recommendation', r => r.relatorio ? (
              <span className={`tag-papel tag-recomendacao-${r.relatorio.recomendacao.toLowerCase()}`}>
                {recomendacaoLabel[r.relatorio.recomendacao]}
              </span>
            ) : '—')}
            {linha('Perceived level', r => r.relatorio ? nivelPercebidoLabel[r.relatorio.nivelPercebido] : '—')}
            {linha('Integridade', r => textoIntegridade(r))}
            {linha('Summary', r => r.relatorio?.resumoExecutivo ?? '—')}
            {linha('Strengths', r => <Lista itens={r.relatorio?.pontosFortes ?? []} />)}
            {linha('Improvement points', r => <Lista itens={r.relatorio?.pontosFracos ?? []} />)}
            {topicos.length > 0 && (
              <tr className="comparacao-secao">
                <th scope="rowgroup" colSpan={dados.length + 1}>Average score by topic</th>
              </tr>
            )}
            {topicos.map(topico => (
              <tr key={topico}>
                <th scope="row">{topico}</th>
                {medias.map((m, i) => (
                  <td key={dados[i].resumo.interviewId}>{m.has(topico) ? fmt1.format(m.get(topico) as number) : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="painel-texto comparacao-nota-rodape">
        The questions are generated by the AI for each candidate, so not all go through the same topics. The recommendation is an AI suggestion, not a decision.
      </p>

      <div className="report-acoes nao-imprimir">
        <button type="button" className="botao-secundario" onClick={() => window.print()}>
          Print / Save PDF
        </button>
        {voltar}
      </div>
    </div>
  );
}
