export function LoadingIndicator({ phase }: { phase: 'evaluating' | 'loading-question' }) {
  const texto = phase === 'evaluating' ? 'Analyzing your answer...' : 'Preparing next question...';
  return (
    <div className="loading-indicator">
      <span className="typing-dots" aria-hidden="true">
        <span /><span /><span />
      </span>
      {texto}
    </div>
  );
}
