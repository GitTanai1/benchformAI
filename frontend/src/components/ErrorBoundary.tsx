import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { reportarErro } from '../lib/monitoramento';

interface Props {
  children: ReactNode;
}

interface State {
  erro: Error | null;
}

// Rede de segurança pra erros de renderização: sem isto, uma exceção em
// qualquer componente derruba a árvore inteira e o usuário vê tela branca.
// Precisa ser class component — é a única forma de implementar um error
// boundary no React.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { erro: null };

  static getDerivedStateFromError(erro: Error): State {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', erro, info.componentStack);
    // Vai para o Sentry quando ele está ligado (ver lib/monitoramento).
    reportarErro(erro, { componentStack: info.componentStack ?? '' });
  }

  render() {
    if (this.state.erro) {
      return (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>The screen locked for an unexpected error. Reload usually resolves.</p>
          <button type="button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}
