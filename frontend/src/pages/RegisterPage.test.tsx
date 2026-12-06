import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterPage } from './RegisterPage';
import { ApiError } from '../api/client';
import { renderWithProviders } from '../test-utils';
import { authApi } from '../api/authApi';
import { useSlowRequestHint } from '../hooks/useSlowRequestHint';

const navigateSpy = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateSpy };
});

vi.mock('../api/authApi', () => ({
  authApi: { login: vi.fn(), register: vi.fn() },
}));

// Depois de cadastrar um recrutador, a sessão vira de recrutador e o
// CompanyProvider busca a empresa — não deve sair pra rede no teste.
vi.mock('../api/companyApi', () => ({
  companyApi: { get: vi.fn().mockReturnValue(new Promise(() => {})), invites: vi.fn() },
}));

// Gatilho por tempo coberto em useSlowRequestHint.test.ts.
vi.mock('../hooks/useSlowRequestHint', () => ({ useSlowRequestHint: vi.fn() }));

const CPF_VALIDO = '529.982.247-25';

describe('RegisterPage', () => {
  beforeEach(() => {
    navigateSpy.mockReset();
    vi.mocked(authApi.register).mockReset();
    vi.mocked(useSlowRequestHint).mockReset();
  });
  afterEach(() => localStorage.clear());

  async function preencher(
    user: ReturnType<typeof userEvent.setup>,
    { senha = 'segredo123', confirmar = 'segredo123', cpf = CPF_VALIDO } = {},
  ) {
    await user.type(screen.getByLabelText('Name'), 'Bruno');
    await user.type(screen.getByLabelText('Email'), 'bruno@teste.com');
    await user.type(screen.getByLabelText('CPF'), cpf);
    await user.type(screen.getByLabelText('Password'), senha);
    await user.type(screen.getByLabelText('Confirm password'), confirmar);
  }

  async function preencherEEnviar(user: ReturnType<typeof userEvent.setup>) {
    await preencher(user);
    await user.click(screen.getByRole('button', { name: 'Sign up' }));
  }

  it('formata o CPF enquanto digita', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await user.type(screen.getByLabelText('CPF'), '52998224725');
    expect(screen.getByLabelText('CPF')).toHaveValue('529.982.247-25');
  });

  it('cadastro com sucesso: chama register com o cpf só dígitos, loga e navega', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok-novo', nome: 'Bruno', tipo: 'CANDIDATO', emailConfirmado: false });
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencherEEnviar(user);

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/'));
    // Sem mexer na escolha, o cadastro é de candidato.
    expect(authApi.register).toHaveBeenCalledWith({
      email: 'bruno@teste.com', senha: 'segredo123', nome: 'Bruno', tipo: 'CANDIDATO', cpf: '52998224725',
    });
    expect(localStorage.getItem('token')).toBe('tok-novo');
    // Cadastro comum: a sessão começa com o aviso de confirmar o email.
    expect(localStorage.getItem('emailConfirmado')).toBe('false');
  });

  it('vindo do link de um teste, manda o token do convite junto e volta pro teste', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok-novo', nome: 'Bruno', tipo: 'CANDIDATO', emailConfirmado: true });
    renderWithProviders(<RegisterPage />, { route: '/register?voltar=%2Fteste%2Ftok123' });

    await preencherEEnviar(user);

    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/teste/tok123'));
    expect(vi.mocked(authApi.register).mock.calls[0][0]).toMatchObject({ conviteTeste: 'tok123' });
    expect(localStorage.getItem('emailConfirmado')).toBe('true');
  });
  // Recrutador que funda a empresa: sem campo de CPF (nome da empresa
  // obrigatório, CNPJ opcional).
  async function preencherRecrutador(user: ReturnType<typeof userEvent.setup>, cnpj?: string) {
    await user.click(screen.getByRole('radio', { name: /Register my company/ }));
    await user.type(screen.getByLabelText('Name'), 'Bruno');
    await user.type(screen.getByLabelText('Company name'), 'Acme');
    await user.type(screen.getByLabelText('Email'), 'bruno@teste.com');
    if (cnpj) await user.type(screen.getByLabelText('Company CNPJ (optional)'), cnpj);
    await user.type(screen.getByLabelText('Password'), 'segredo123');
    await user.type(screen.getByLabelText('Confirm password'), 'segredo123');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));
  }

  it('recrutador sem CNPJ: não pede CPF, cadastra como RECRUTADOR e guarda o tipo da sessão', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok-rh', nome: 'Bruno', tipo: 'RECRUTADOR', emailConfirmado: false });
    renderWithProviders(<RegisterPage />, { route: '/register' });

    expect(screen.getByRole('radio', { name: /Candidate/ })).toBeChecked();
    await preencherRecrutador(user);

    expect(screen.queryByLabelText('CPF')).not.toBeInTheDocument();
    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/'));
    expect(authApi.register).toHaveBeenCalledWith({
      email: 'bruno@teste.com', senha: 'segredo123', nome: 'Bruno', tipo: 'RECRUTADOR', nomeEmpresa: 'Acme',
    });
    expect(localStorage.getItem('tipo')).toBe('RECRUTADOR');
  });

  it('?perfil=empresa (vindo da página inicial): já abre no caminho de cadastrar a empresa', () => {
    renderWithProviders(<RegisterPage />, { route: '/register?perfil=empresa' });

    expect(screen.getByRole('radio', { name: /Register my company/ })).toBeChecked();
    expect(screen.getByLabelText('Company name')).toBeInTheDocument();
  });

  it('recrutador com CNPJ: formata enquanto digita', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await user.click(screen.getByRole('radio', { name: /Register my company/ }));
    await user.type(screen.getByLabelText('Company CNPJ (optional)'), '11222333000181');

    expect(screen.getByLabelText('Company CNPJ (optional)')).toHaveValue('11.222.333/0001-81');
  });

  it('recrutador com CNPJ: envia só os dígitos', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok-rh', nome: 'Bruno', tipo: 'RECRUTADOR', emailConfirmado: false });
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencherRecrutador(user, '11222333000181');

    await waitFor(() => expect(authApi.register).toHaveBeenCalledWith({
      email: 'bruno@teste.com', senha: 'segredo123', nome: 'Bruno', tipo: 'RECRUTADOR', nomeEmpresa: 'Acme', cnpj: '11222333000181',
    }));
  });

  it('recrutador de existing company: explica o convite de equipe e não oferece cadastro', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await user.click(screen.getByRole('radio', { name: /existing company/ }));

    const explicacao = screen.getByRole('region', { name: 'How to join your company’s team' });
    expect(explicacao).toHaveTextContent('own account');
    expect(explicacao).toHaveTextContent('Team');
    expect(screen.queryByRole('button', { name: 'Sign up' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    // Dá pra voltar e cadastrar normalmente.
    await user.click(screen.getByRole('radio', { name: /Candidate/ }));
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument();
  });

  it('já logado: não mostra o formulário de cadastro', () => {
    renderWithProviders(<RegisterPage />, { route: '/register', auth: { token: 'tok', nome: 'Bruno' } });

    expect(screen.queryByRole('heading', { name: 'Create account' })).not.toBeInTheDocument();
  });

  it('recrutador com Invalid CNPJ: mostra erro e nem chama a API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencherRecrutador(user, '11222333000182');

    expect(await screen.findByText(/Invalid CNPJ/)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('CPF inválido: mostra erro e nem chama a API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencher(user, { cpf: '111.111.111-11' });
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('Invalid number. Check the numbers.')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('erro da API (ex.: email já usado) aparece na tela e não navega', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockRejectedValue(new Error('Email já cadastrado'));
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencherEEnviar(user);

    expect(await screen.findByText('Email já cadastrado')).toBeInTheDocument();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('senha e confirmação diferentes: mostra erro e nem chama a API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await preencher(user, { senha: 'segredo123', confirmar: 'outra-coisa' });
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('Passwords don\'t match.')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('renderiza o aviso de "servidor acordando" quando useSlowRequestHint indica lentidão', () => {
    vi.mocked(useSlowRequestHint).mockReturnValue(true);
    renderWithProviders(<RegisterPage />, { route: '/register' });

    expect(screen.getByText(/server is waking up/i)).toBeInTheDocument();
  });

  it('email já cadastrado: o erro aparece no campo de email', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new ApiError('Email já cadastrado: ana@x.com', 409, 'AUTH_EMAIL_TAKEN'));
    renderWithProviders(<RegisterPage />);

    await userEvent.type(screen.getByLabelText('Name'), 'Ana');
    await userEvent.type(screen.getByLabelText('Email'), 'ana@x.com');
    await userEvent.type(screen.getByLabelText('CPF'), '52998224725');
    await userEvent.type(screen.getByLabelText('Password'), 'segredo1');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'segredo1');
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    const campo = await screen.findByLabelText(/^Email/);
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo.closest('label')).toHaveTextContent('Email já cadastrado: ana@x.com');

    await userEvent.type(campo, 'a');
    expect(campo).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText(/Email já cadastrado/)).not.toBeInTheDocument();
  });
});
