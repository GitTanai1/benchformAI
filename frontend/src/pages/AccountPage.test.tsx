import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountPage } from './AccountPage';
import { ApiError } from '../api/client';
import { renderWithProviders } from '../test-utils';
import { accountApi } from '../api/accountApi';
import { prepararImagem } from '../lib/imagem';
import type { AccountDetails } from '../types/interview';

// O jsdom não tem canvas: a redução da imagem fica de fora, só o fluxo da tela é testado.
vi.mock('../lib/imagem', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/imagem')>();
  return { ...actual, prepararImagem: vi.fn() };
});

const navigateSpy = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateSpy };
});

vi.mock('../api/accountApi', () => ({
  accountApi: {
    get: vi.fn(), updateNome: vi.fn(), changePassword: vi.fn(), remove: vi.fn(), uploadFoto: vi.fn(), removeFoto: vi.fn(),
  },
}));

const detalhes: AccountDetails = {
  nome: 'Ana',
  email: 'ana@teste.com',
  cpfMascarado: '529.***.***-25',
  criadoEm: '2026-01-05T10:00:00Z',
  tipo: 'CANDIDATO',
  nomeEmpresa: null,
  papelEmpresa: null,
};

function render() {
  return renderWithProviders(<AccountPage />, { route: '/conta', auth: { token: 'tok', nome: 'Ana' } });
}

describe('AccountPage', () => {
  beforeEach(() => {
    navigateSpy.mockReset();
    vi.mocked(accountApi.get).mockReset().mockResolvedValue(detalhes);
    vi.mocked(accountApi.updateNome).mockReset();
    vi.mocked(accountApi.changePassword).mockReset();
    vi.mocked(accountApi.remove).mockReset();
  });
  afterEach(() => localStorage.clear());

  it('mostra os detalhes da conta (nome, email, CPF mascarado, membro desde)', async () => {
    render();

    expect(await screen.findByText('ana@teste.com')).toBeInTheDocument();
    expect(screen.getByText('529.***.***-25')).toBeInTheDocument();
    expect(screen.getByText('Candidate')).toBeInTheDocument();
    expect(screen.getByText('1/5/2026')).toBeInTheDocument();
  });

  it('recrutador: mostra a empresa e o papel nela no lugar do CPF', async () => {
    vi.mocked(accountApi.get).mockResolvedValue({
      ...detalhes, tipo: 'RECRUTADOR', cpfMascarado: null, nomeEmpresa: 'Acme', papelEmpresa: 'ADMIN',
    });
    render();

    expect(await screen.findByText('Acme')).toBeInTheDocument();
    expect(screen.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByText('Recruiter')).toBeInTheDocument();
    expect(screen.queryByText('CPF')).not.toBeInTheDocument();
  });

  it('aba Configurações traz editar nome, trocar senha e excluir conta', async () => {
    const user = userEvent.setup();
    render();
    await screen.findByText('ana@teste.com');

    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    expect(screen.getByRole('heading', { name: 'Edit Name' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Change password' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Delete Account' })).toBeInTheDocument();
  });

  it('editar nome: chama a API e confirma na tela', async () => {
    const user = userEvent.setup();
    vi.mocked(accountApi.updateNome).mockResolvedValue({ ...detalhes, nome: 'Ana Paula' });
    render();
    await screen.findByText('ana@teste.com');
    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    const input = screen.getByLabelText('Display name');
    await user.clear(input);
    await user.type(input, 'Ana Paula');
    await user.click(screen.getByRole('button', { name: 'Save Name' }));

    expect(await screen.findByText('Name updated.')).toBeInTheDocument();
    expect(accountApi.updateNome).toHaveBeenCalledWith('Ana Paula');
  });

  it('trocar senha com confirmação diferente: erro local, não chama a API', async () => {
    const user = userEvent.setup();
    render();
    await screen.findByText('ana@teste.com');
    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    await user.type(screen.getByLabelText('Current password'), 'atual123');
    await user.type(screen.getByLabelText('New Password'), 'novaSenha123');
    await user.type(screen.getByLabelText('Confirm new password'), 'divergente1');
    await user.click(screen.getByRole('button', { name: 'Change password' }));

    expect(await screen.findByText('Passwords don\'t match.')).toBeInTheDocument();
    expect(accountApi.changePassword).not.toHaveBeenCalled();
  });

  it('trocar senha ok: chama a API e confirma', async () => {
    const user = userEvent.setup();
    vi.mocked(accountApi.changePassword).mockResolvedValue(undefined);
    render();
    await screen.findByText('ana@teste.com');
    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    await user.type(screen.getByLabelText('Current password'), 'atual123');
    await user.type(screen.getByLabelText('New Password'), 'novaSenha123');
    await user.type(screen.getByLabelText('Confirm new password'), 'novaSenha123');
    await user.click(screen.getByRole('button', { name: 'Change password' }));

    expect(await screen.findByText('Password changed.')).toBeInTheDocument();
    expect(accountApi.changePassword).toHaveBeenCalledWith('atual123', 'novaSenha123');
  });

  it('excluir conta: só habilita após confirmar, chama a API e vai pro login', async () => {
    const user = userEvent.setup();
    vi.mocked(accountApi.remove).mockResolvedValue(undefined);
    render();
    await screen.findByText('ana@teste.com');
    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    const botao = screen.getByRole('button', { name: 'Delete My Account' });
    expect(botao).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: /I understand that this cannot be undone/i }));
    expect(botao).toBeEnabled();

    await user.click(botao);

    await waitFor(() => expect(accountApi.remove).toHaveBeenCalled());
    expect(navigateSpy).toHaveBeenCalledWith('/login', { replace: true });
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('erro ao carregar a conta mostra a mensagem', async () => {
    vi.mocked(accountApi.get).mockRejectedValue(new Error('Session expired. Log in again.'));
    render();

    expect(await screen.findByText('Session expired. Log in again.')).toBeInTheDocument();
  });

  it('senha atual errada: avisa no campo, sem falar em email', async () => {
    vi.mocked(accountApi.changePassword).mockRejectedValue(new ApiError('Invalid email or password', 401, 'AUTH_INVALID_CREDENTIALS'));
    renderWithProviders(<AccountPage />, { route: '/conta?tab=config', auth: { token: 't', nome: 'Ana' } });

    await userEvent.type(await screen.findByLabelText('Current password'), 'errada');
    await userEvent.type(screen.getByLabelText('New Password'), 'segredo1');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'segredo1');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));

    expect(await screen.findByText('Incorrect current password.')).toBeInTheDocument();
    expect(screen.queryByText('Invalid email or password')).not.toBeInTheDocument();
  });

  describe('foto (só recrutador)', () => {
    const recrutador: AccountDetails = {
      ...detalhes, tipo: 'RECRUTADOR', cpfMascarado: null, nomeEmpresa: 'Acme', papelEmpresa: 'RECRUTADOR', fotoId: null,
    };

    it('candidato não vê a seção Foto', async () => {
      const user = userEvent.setup();
      render();
      await screen.findByText('ana@teste.com');
      await user.click(screen.getByRole('tab', { name: 'Settings' }));

      expect(screen.queryByRole('heading', { name: 'Photo' })).not.toBeInTheDocument();
    });

    it('recrutador envia a foto reduzida, que entra no lugar da inicial, e pode removê-la', async () => {
      const user = userEvent.setup();
      const reduzida = new Blob(['r'], { type: 'image/webp' });
      vi.mocked(accountApi.get).mockResolvedValue(recrutador);
      vi.mocked(prepararImagem).mockResolvedValue(reduzida);
      vi.mocked(accountApi.uploadFoto).mockResolvedValue({ ...recrutador, fotoId: 'img-9' });
      vi.mocked(accountApi.removeFoto).mockResolvedValue(recrutador);
      const { container } = render();
      await screen.findByText('ana@teste.com');
      await user.click(screen.getByRole('tab', { name: 'Settings' }));

      await user.upload(screen.getByTestId('foto-arquivo'), new File(['x'], 'eu.png', { type: 'image/png' }));

      expect(accountApi.uploadFoto).toHaveBeenCalledWith(reduzida);
      expect(await screen.findByText('Up-to-date photo.')).toBeInTheDocument();
      expect(container.querySelector('img.foto-usuario')?.getAttribute('src')).toMatch(/\/images\/img-9$/);

      await user.click(screen.getByRole('button', { name: 'Remove photo' }));
      expect(await screen.findByText('Photo removed.')).toBeInTheDocument();
      expect(container.querySelector('img.foto-usuario')).toBeNull();
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeInTheDocument();
    });
  });
});
