import { useSlowRequestHint } from '../hooks/useSlowRequestHint';

// Aparece só quando a espera passa do normal: parado há um tempo, o servidor
// leva até 2 minutos para acordar (cold start do Render).
export function HintServidor({ ativo }: { ativo: boolean }) {
  const acordando = useSlowRequestHint(ativo);
  if (!acordando) return null;
  return (
    <p className="hint-servidor" role="status">
      The server is waking up. The first answer can take up to 2 minutes: you can leave this screen open.
    </p>
  );
}

// Carga de dados de uma tela. Não usar onde a espera é da IA (ex.: gerar o
// relatório): ali a demora é normal e o aviso seria falso.
export function Carregando({ texto }: { texto: string }) {
  return (
    <div className="carregando">
      <p>{texto}</p>
      <HintServidor ativo />
    </div>
  );
}
