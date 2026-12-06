import { Link } from 'react-router-dom';

export function NaoEncontradoPage() {
  return (
    <div className="auth-page">
      <div className="auth-form">
        <h1>Page not found</h1>
        <p className="auth-intro">
          This address does not exist or changed. If it came from a link, check if it was copied whole.
        </p>
        <Link className="botao-link" to="/">Go to home</Link>
      </div>
    </div>
  );
}
