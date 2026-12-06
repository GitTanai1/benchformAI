import type { SinaisIntegridade } from '../types/interview';
import { descreverAlertas, formatarSegundos } from '../lib/integridade';
import type { ResumoIntegridade } from '../lib/integridade';

// Linha embaixo de cada resposta, no resultado do candidato (só o recrutador vê).
export function IntegridadeResposta({ sinais }: { sinais: SinaisIntegridade }) {
  const alertas = descreverAlertas(sinais);
  const tempo = sinais.segundosResposta != null ? `Responded in ${formatarSegundos(sinais.segundosResposta)}` : null;
  const partes = alertas.length > 0 ? alertas : ['No paste attempts or tab switches'];
  return (
    <p className={`integridade-resposta${alertas.length > 0 ? ' integridade-alerta' : ''}`}>
      {alertas.length > 0 && <span aria-hidden="true">⚠ </span>}
      {[...partes, ...(tempo ? [tempo] : [])].join(' · ')}
    </p>
  );
}

// Quadro no topo do resultado do candidato, com os totais do teste.
export function IntegridadeResumo({ resumo }: { resumo: ResumoIntegridade }) {
  const alerta = resumo.comAlerta > 0;
  return (
    <section className={`integridade-resumo${alerta ? ' integridade-alerta' : ''}`} aria-label="Assessment integrity">
      <strong>{alerta ? 'Integrity alerts' : 'Assessment integrity'}</strong>
      <p>
        {alerta
          ? `${resumo.comAlerta} of ${resumo.medidas} answers flagged: ` +
            [
              resumo.colagens > 0 ? `${resumo.colagens} blocked paste attempt${resumo.colagens === 1 ? '' : 's'}` : null,
              resumo.saidas > 0
                ? `${resumo.saidas} tab switch${resumo.saidas === 1 ? '' : 's'} (${formatarSegundos(resumo.segundosFora)} out)`
                : null,
            ].filter(Boolean).join(' and ') + '.'
          : 'The candidate did not try to paste or leave the tab during the answers.'}
      </p>
      <p className="integridade-nota">
        These browser signals are not proof of misconduct. Review them alongside the candidate’s answers and follow up if needed.
      </p>
    </section>
  );
}
