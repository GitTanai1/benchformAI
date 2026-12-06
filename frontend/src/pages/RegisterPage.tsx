import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import { HintServidor } from '../components/HintServidor';
import { CampoErro } from '../components/CampoErro';
import { ApiError } from '../api/client';
import { PasswordInput } from '../components/PasswordInput';
import { formatCpf, isValidCpf, onlyDigits } from '../lib/cpf';
import { formatCnpj, isValidCnpj, onlyDigitsCnpj } from '../lib/cnpj';
import { destinoSeguro } from '../lib/redirect';
import type { TipoConta } from '../types/interview';

// Três caminhos, e não dois tipos de conta: "recrutador" sozinho dava a
// entender que cada recrutador cria a sua conta aqui, e quem trabalha numa
// empresa que já existe acabava fundando uma empresa duplicada. Só quem cria a
// empresa se cadastra por aqui (vira o ADMIN); os demais entram pelo convite de
// equipe, cada um com o próprio login. CONVITE não cria conta: só explica.
type Caminho = 'CANDIDATO' | 'EMPRESA' | 'CONVITE';

const OPCOES: { valor: Caminho; titulo: string; descricao: string }[] = [
  { valor: 'CANDIDATO', titulo: 'Candidate', descricao: 'Practice interviews and take employer assessments' },
  { valor: 'EMPRESA', titulo: 'Register my company', descricao: 'Create a workspace and become its administrator' },
  { valor: 'CONVITE', titulo: 'Join an existing company', descricao: 'Use an invitation from your company administrator' },
];

export function RegisterPage() {
  // Vindo do link de um teste: ?voltar= traz a pessoa de volta pro convite
  // depois do cadastro, e ?email= já preenche o email convidado.
  const [searchParams] = useSearchParams();
  const voltar = destinoSeguro(searchParams.get('voltar'));
  // Vindo do link de um teste, o token dele vai junto: se o convite for para
  // este email, a conta já nasce com o email confirmado.
  const conviteTeste = voltar?.match(/^\/teste\/([^/?#]+)$/)?.[1];
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  // Fixo depois do cadastro (um tipo por conta) — por isso a escolha vem
  // primeiro no formulário, antes dos dados pessoais.
  // ?perfil=empresa: vindo de "Cadastrar minha empresa" na página inicial.
  const [caminho, setCaminho] = useState<Caminho>(() => (searchParams.get('perfil') === 'empresa' ? 'EMPRESA' : 'CANDIDATO'));
  const [nomeEmpresa, setNomeEmpresa] = useState('');
  const [cnpj, setCnpj] = useState('');
  const ehCandidato = caminho === 'CANDIDATO';
  const tipo: TipoConta = ehCandidato ? 'CANDIDATO' : 'RECRUTADOR';
  const [erro, setErro] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<Partial<Record<'email' | 'cpf' | 'cnpj' | 'confirmarSenha', string>>>({});
  const [carregando, setCarregando] = useState(false);
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const erros: typeof errosCampo = {};

    // Checagem do documento no cliente (mesmo algoritmo do backend, ver lib/cpf
    // e lib/cnpj) — barra o erro antes de gastar a chamada. O back revalida de
    // qualquer jeito. Candidato: CPF obrigatório. Recrutador: CNPJ opcional,
    // validado só se preenchido.
    if (ehCandidato && !isValidCpf(cpf)) erros.cpf = 'Invalid number. Check the numbers.';
    if (!ehCandidato && cnpj !== '' && !isValidCnpj(cnpj)) {
      erros.cnpj = 'Invalid CNPJ. Check the numbers or leave the field blank.';
    }

    // Confirmação de senha é só no cliente — o backend recebe um campo só
    // (ver RegisterRequest). Barra o erro de digitação antes de gastar a chamada.
    if (senha !== confirmarSenha) erros.confirmarSenha = 'Passwords don\'t match.';

    setErrosCampo(erros);
    if (Object.keys(erros).length > 0) return;

    setCarregando(true);
    try {
      const resposta = await authApi.register({
        email,
        senha,
        nome,
        tipo,
        // Só os campos do tipo escolhido vão pro backend — se a pessoa
        // preencheu um e trocou de tipo, o outro não é enviado. O recrutador
        // funda a empresa aqui (vira administrador dela).
        ...(ehCandidato
          ? { cpf: onlyDigits(cpf), ...(conviteTeste ? { conviteTeste } : {}) }
          : {
              nomeEmpresa: nomeEmpresa.trim(),
              ...(cnpj !== '' ? { cnpj: onlyDigitsCnpj(cnpj) } : {}),
            }),
      });
      login(resposta.token, resposta.nome, resposta.tipo, resposta.emailConfirmado);
      navigate(voltar ?? '/');
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === 'AUTH_EMAIL_TAKEN') setErrosCampo({ email: err.message });
      else if (err instanceof ApiError && err.errorCode === 'AUTH_CPF_TAKEN') setErrosCampo({ cpf: err.message });
      else setErro(err instanceof Error ? err.message : 'Error signing up');
    } finally {
      setCarregando(false);
    }
  }

  // Já logado: mesmo motivo do LoginPage.
  if (isAuthenticated) return <Navigate to={voltar ?? '/'} replace />;

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <fieldset className="tipo-conta">
          <legend>How are you going to use the platform?</legend>
          {OPCOES.map(opcao => (
            <label key={opcao.valor} className="tipo-conta-opcao">
              <input
                type="radio"
                name="tipo"
                value={opcao.valor}
                checked={caminho === opcao.valor}
                onChange={() => setCaminho(opcao.valor)}
              />
              <span className="tipo-conta-titulo">{opcao.titulo}</span>
              <span className="tipo-conta-descricao">{opcao.descricao}</span>
            </label>
          ))}
        </fieldset>
        {caminho === 'CONVITE' ? <EntrarPorConvite /> : (
          <>
            <label>
              Name
              <input type="text" value={nome} onChange={e => setNome(e.target.value)} required />
            </label>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrosCampo({ ...errosCampo, email: undefined }); }}
                aria-invalid={Boolean(errosCampo.email)}
                required
              />
              <CampoErro mensagem={errosCampo.email} />
            </label>
            {ehCandidato ? (
              <label>
                CPF
                <input
                  type="text"
                  inputMode="numeric"
                  value={cpf}
                  onChange={e => { setCpf(formatCpf(e.target.value)); setErrosCampo({ ...errosCampo, cpf: undefined }); }}
                  placeholder="000.000.000-00"
                  maxLength={14}
                  aria-invalid={Boolean(errosCampo.cpf)}
                  required
                />
                <CampoErro mensagem={errosCampo.cpf} />
              </label>
            ) : (
              <>
                <label>
                  Company name
                  <input type="text" value={nomeEmpresa} onChange={e => setNomeEmpresa(e.target.value)} required />
                </label>
                <label>
                  Company CNPJ (optional)
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cnpj}
                    onChange={e => { setCnpj(formatCnpj(e.target.value)); setErrosCampo({ ...errosCampo, cnpj: undefined }); }}
                    placeholder="00.000.000/0000-00"
                    maxLength={18}
                    aria-invalid={Boolean(errosCampo.cnpj)}
                  />
                  <CampoErro mensagem={errosCampo.cnpj} />
                </label>
              </>
            )}
            <label>
              Password
              <PasswordInput
                value={senha}
                onChange={e => setSenha(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <label>
              Confirm password
              <PasswordInput
                value={confirmarSenha}
                onChange={e => { setConfirmarSenha(e.target.value); setErrosCampo({ ...errosCampo, confirmarSenha: undefined }); }}
                autoComplete="new-password"
                minLength={6}
                aria-invalid={Boolean(errosCampo.confirmarSenha)}
                required
              />
              <CampoErro mensagem={errosCampo.confirmarSenha} />
            </label>
            <button type="submit" disabled={carregando}>
              {carregando ? 'Creating account...' : 'Sign up'}
            </button>
            <HintServidor ativo={carregando} />
          </>
        )}
        <p className="auth-switch">
          Already have an account? <Link to={voltar ? `/login?voltar=${encodeURIComponent(voltar)}` : '/login'}>Sign in</Link>
        </p>
      </form>
    </div>
  );
}

// Recrutador de uma empresa que já está na plataforma: não há cadastro aqui.
// A conta dele nasce do convite de equipe (TeamInviteAcceptPage), já dentro da
// empresa e com login próprio — nunca o login compartilhado da empresa.
function EntrarPorConvite() {
  return (
    <div className="convite-equipe-explicacao" role="region" aria-label="How to join your company’s team">
      <p>
        Each recruiter has their <strong>own account</strong>No one uses the company's login.
      </p>
      <ol>
        <li>Ask your company administrator to invite you on <strong>Team</strong>.</li>
        <li>Open the link to the invitation he sends you (by email or message).</li>
        <li>Create your password. You're already on the company team.</li>
      </ol>
      <p className="hint-campo">
        You don't know who the manager is? He's the one who registered the company on the platform. If your company isn't here yet, choose "I want to register my company".
      </p>
    </div>
  );
}
