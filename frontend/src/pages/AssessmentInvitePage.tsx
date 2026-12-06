import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { interviewApi } from '../api/interviewApi';
import { ApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { formatarData } from '../lib/datas';
import { duracaoEstimada } from '../lib/duracao';
import { prazoCurto, prazoLabel } from '../lib/prazos';
import { propsMarca } from '../lib/cor';
import { ComoFuncionaTeste } from '../components/ComoFuncionaTeste';
import { ConviteDescricoes } from '../components/ConviteDescricoes';
import { ErroCarga } from '../components/ErroCarga';
import { LogoEmpresa } from '../components/LogoEmpresa';
import { Carregando, HintServidor } from '../components/HintServidor';
import { nivelLabel } from '../labels';
import type { CandidateAssessmentInvite } from '../types/interview';

// Link do convite de teste (/teste/:token), público. Mostra a empresa e o
// teste; o candidato precisa ter conta, então quem não está logado vai pro
// login/cadastro com ?voltar= e cai aqui de novo. O aceite cria a entrevista
// e segue pro chat.
export function AssessmentInvitePage() {
  const { token = '' } = useParams();
  const { isAuthenticated, tipo, logout, setEmailConfirmado } = useAuth();
  const navigate = useNavigate();
  const [convite, setConvite] = useState<CandidateAssessmentInvite | null>(null);
  const [invalido, setInvalido] = useState<string | null>(null);
  const [falhaCarga, setFalhaCarga] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [contaErrada, setContaErrada] = useState(false);
  const [comecando, setComecando] = useState(false);

  useEffect(() => {
    setFalhaCarga(null);
    authApi.getAssessmentInvite(token)
      .then(setConvite)
      .catch(err => {
        // Rede ou servidor fora do ar não dizem nada sobre o convite: mandar a
        // pessoa pedir um link novo seria errado.
        const recusado = err instanceof ApiError && err.status < 500;
        if (recusado) setInvalido(err.message);
        else setFalhaCarga(err instanceof Error ? err.message : 'Error loading invitation');
      });
  }, [token, tentativa]);

  const voltar = encodeURIComponent(`/teste/${token}`);

  function sair() {
    logout();
    setErro(null);
    setContaErrada(false);
  }

  async function comecar() {
    if (!convite) return;
    setErro(null);
    setContaErrada(false);
    setComecando(true);
    try {
      // O token do link vai junto: ter o link prova o email, então o aceite
      // também confirma a conta (quem ainda não tinha confirmado).
      const interview = await interviewApi.acceptAssessmentInvite(convite.inviteId, token);
      setEmailConfirmado(true);
      navigate(`/interview/${interview.id}`, { replace: true });
    } catch (err) {
      setContaErrada(err instanceof ApiError && err.errorCode === 'ASSESSMENT_INVITE_WRONG_ACCOUNT');
      setErro(err instanceof Error ? err.message : 'Unable to start test');
      setComecando(false);
    }
  }

  if (invalido) {
    return (
      <div className="auth-page">
        <div className="auth-form">
          <h1>Invitation unavailable</h1>
          <p className="erro" role="alert">{invalido}</p>
          <p className="auth-intro">
            If you have not yet taken the test, ask for a new link to the company. Tests you have already started continue in the Invitations tab.
          </p>
          <p className="auth-switch"><Link to="/">Go to home</Link></p>
        </div>
      </div>
    );
  }

  if (falhaCarga) {
    return (
      <div className="auth-page">
        <ErroCarga mensagem={falhaCarga} onTentar={() => setTentativa(t => t + 1)} />
      </div>
    );
  }

  if (!convite) {
    return <div className="auth-page"><Carregando texto="Loading invitation..." /></div>;
  }

  return (
    <div className="auth-page">
      <div {...propsMarca(convite.corMarcaEmpresa, 'auth-form convite-teste')}>
        <div className="convite-empresa-cabecalho">
          <LogoEmpresa logoId={convite.logoEmpresaId} nome={convite.nomeEmpresa} />
          <p className="convite-teste-empresa">Assessment {convite.nomeEmpresa}</p>
        </div>
        <h1>{convite.titulo}</h1>
        <dl className="convite-teste-dados">
          <div><dt>Stack</dt><dd>{convite.stack}</dd></div>
          <div><dt>Level</dt><dd>{nivelLabel[convite.nivel] ?? convite.nivel}</dd></div>
          <div><dt>Questions</dt><dd>{convite.totalPerguntas}</dd></div>
          <div><dt>Duration</dt><dd>{duracaoEstimada(convite.totalPerguntas)}</dd></div>
          <div>
            <dt>Start by</dt>
            <dd className={prazoCurto(convite.expiraEm) ? 'convite-prazo-curto' : undefined}>
              {formatarData(convite.expiraEm)}
              {prazoCurto(convite.expiraEm) && ` (${prazoLabel(convite.expiraEm)})`}
            </dd>
          </div>
        </dl>
        <ConviteDescricoes convite={convite} abertos />
        <p className="auth-intro">
          It's an interview with the AI, like a practice, but the answers go to the company.
        </p>
        <ComoFuncionaTeste totalPerguntas={convite.totalPerguntas} aberto />

        {erro && <p className="erro" role="alert">{erro}</p>}

        {!isAuthenticated && (
          <>
            <p className="auth-intro">
              The invitation is for <strong>{convite.email}</strong>. Enter or create your candidate account with this email to take the test.
            </p>
            <Link className="botao-link" to={`/login?voltar=${voltar}`}>Sign in</Link>
            <Link
              className="botao-link botao-link-secundario"
              to={`/register?voltar=${voltar}&email=${encodeURIComponent(convite.email)}`}
            >
              Create candidate account
            </Link>
          </>
        )}

        {isAuthenticated && tipo === 'RECRUTADOR' && (
          <>
            <p className="aviso">
              You're in a recruiter account <strong>{convite.email}</strong>.
            </p>
            <button type="button" onClick={sair}>Sign out</button>
          </>
        )}

        {isAuthenticated && tipo === 'CANDIDATO' && (
          contaErrada ? (
            <button type="button" onClick={sair}>Sign out and sign in with {convite.email}</button>
          ) : (
            <button type="button" onClick={comecar} disabled={comecando}>
              {comecando ? 'Preparing the test...' : 'Start assessment'}
            </button>
          )
        )}
        <HintServidor ativo={comecando} />
      </div>
    </div>
  );
}
