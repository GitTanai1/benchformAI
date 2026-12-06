import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { interviewApi } from '../api/interviewApi';
import { ErroCarga } from '../components/ErroCarga';
import { Carregando } from '../components/HintServidor';
import type { PublicReport } from '../types/interview';
import { nivelPercebidoLabel, recomendacaoLabel, nivelLabel } from '../labels';

// Versão pública do relatório — acessível sem login via link compartilhado
// (ver botão "Compartilhar relatório" em InterviewReportPage). Deliberadamente
// mais enxuta que o relatório completo: sem transcript, sem leitura de
// currículo, só o veredito final que quem recebe o link quer ver.
export function PublicReportPage() {
  const { token } = useParams<{ token: string }>();
  const [report, setReport] = useState<PublicReport | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!token) return;
    setErro(null);
    interviewApi.getPublicReport(token)
      .then(setReport)
      .catch(err => setErro(err instanceof Error ? err.message : 'Error loading report'));
  }, [token, tentativa]);

  if (erro) {
    return (
      <div className="report-page">
        <ErroCarga mensagem={erro} onTentar={() => setTentativa(t => t + 1)} />
        <Link to="/">Go to BenchForm AI</Link>
      </div>
    );
  }

  if (!report) {
    return <div className="report-page"><Carregando texto="Loading report..." /></div>;
  }

  return (
    <div className="report-page">
      <p className="public-report-tag">
        {report.tipo === 'COMPORTAMENTAL' ? 'Behavioral' : 'Technical'} interview report — {report.stack} · {nivelLabel[report.nivel] ?? report.nivel}
      </p>
      <h1>Interview result</h1>

      <div className={`recomendacao recomendacao-${report.recomendacao.toLowerCase()}`}>
        {recomendacaoLabel[report.recomendacao]}
      </div>

      <div className="report-resumo-geral">
        <span
          className="nota-ring"
          style={{ '--pct': `${(report.notaGeral / 10) * 100}%` } as CSSProperties}
        >
          <span className="nota-ring-inner">
            <span className="nota-geral">{report.notaGeral}</span>
            <span className="nota-geral-max">out of 10</span>
          </span>
        </span>
        <span className="nivel-percebido">Perceived level: {nivelPercebidoLabel[report.nivelPercebido]}</span>
      </div>

      <p className="resumo-executivo">{report.resumoExecutivo}</p>

      {report.pontosFortes.length > 0 && (
        <section>
          <h2>Strengths</h2>
          <ul className="pontos-fortes">
            {report.pontosFortes.map((ponto, idx) => <li key={idx}>{ponto}</li>)}
          </ul>
        </section>
      )}

      {report.pontosFracos.length > 0 && (
        <section>
          <h2>Improvement points</h2>
          <ul className="pontos-fracos">
            {report.pontosFracos.map((ponto, idx) => <li key={idx}>{ponto}</li>)}
          </ul>
        </section>
      )}

      <Link to="/" className="nova-entrevista">Powered by BenchForm AI</Link>
    </div>
  );
}
