import { duracaoEstimada } from '../lib/duracao';

// "Como funciona o teste": o que o candidato precisa saber antes de começar um
// teste de empresa. Fica recolhido no topo da aba Convites e aberto na página
// do link. Com `totalPerguntas`, fala do tamanho deste teste.
export function ComoFuncionaTeste({ totalPerguntas, aberto = false }: { totalPerguntas?: number; aberto?: boolean }) {
  return (
    <details className="como-funciona" open={aberto}>
      <summary>How the assessment works</summary>
      <ul>
        <li>
          <strong>One attempt.</strong> You only get one attempt, so set aside some time before you begin.
        </li>
        <li>
          <strong>No timer.</strong> Answer at your own pace.
          {totalPerguntas
            ? ` This assessment has ${totalPerguntas} questions and takes ${duracaoEstimada(totalPerguntas)}.`
            : 'Each invitation shows how many questions you have and how long it takes, on average.'}
        </li>
        <li>
          <strong>You can pause.</strong> Close the page and return from the Invitations tab. The deadline is for starting the assessment, not finishing it.
        </li>
        <li>
          <strong>Leaving ends the assessment.</strong> Select “Leave assessment” to end your attempt. The company receives only the answers you already submitted.
        </li>
        <li>
          <strong>Text or voice.</strong> Type your answer, or record it if your browser supports audio. Review the transcript before submitting.
        </li>
        <li>
          <strong>Integrity checks.</strong> Pasting is disabled. For each answer, the company can see how often you left the assessment tab or window and for how long.
        </li>
        <li>
          <strong>Results go to the company.</strong> Recruiters can see your submitted answers and evaluation. Unlike practice interviews, assessments do not show you scores or feedback.
        </li>
      </ul>
    </details>
  );
}
