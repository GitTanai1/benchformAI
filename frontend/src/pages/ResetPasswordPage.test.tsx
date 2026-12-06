import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResetPasswordPage } from './ResetPasswordPage';
import { renderWithProviders } from '../test-utils';
import { authApi } from '../api/authApi';
import { useSlowRequestHint } from '../hooks/useSlowRequestHint';

vi.mock('../api/authApi', () => ({
  authApi: { resetPassword: vi.fn() },
}));
// Gatilho por tempo coberto em useSlowRequestHint.test.ts.
vi.mock('../hooks/useSlowRequestHint', () => ({ useSlowRequestHint: vi.fn() }));

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.mocked(authApi.resetPassword).mockReset();
    vi.mocked(useSlowRequestHint).mockReset();
  });
  afterEach(() => localStorage.clear());

  it('sem token na URL: mostra link inválido e não renderiza o formulário', () => {
    renderWithProviders(<ResetPasswordPage />, { route: '/redefinir-senha' });

    expect(screen.getByText(/Invalid link/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('New Password')).not.toBeInTheDocument();
  });

  it('redefine a senha com o token da URL e mostra o sucesso', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.resetPassword).mockResolvedValue(undefined);
    renderWithProviders(<ResetPasswordPage />, { route: '/redefinir-senha?token=tok-123' });

    await user.type(screen.getByLabelText('New Password'), 'novaSenha123');
    await user.type(screen.getByLabelText('Confirm new password'), 'novaSenha123');
    await user.click(screen.getByRole('button', { name: 'Save New Password' }));

    expect(await screen.findByText(/Password reset successfully/i)).toBeInTheDocument();
    expect(authApi.resetPassword).toHaveBeenCalledWith('tok-123', 'novaSenha123');
  });

  it('senhas diferentes: erro local, não chama a API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ResetPasswordPage />, { route: '/redefinir-senha?token=tok-123' });

    await user.type(screen.getByLabelText('New Password'), 'novaSenha123');
    await user.type(screen.getByLabelText('Confirm new password'), 'outra-coisa1');
    await user.click(screen.getByRole('button', { name: 'Save New Password' }));

    expect(await screen.findByText('Passwords don\'t match.')).toBeInTheDocument();
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });

  it('token inválido/expirado: mostra a mensagem de erro do backend', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.resetPassword).mockRejectedValue(
      new Error('Invalid or expired recovery link. Ask for a new one.'));
    renderWithProviders(<ResetPasswordPage />, { route: '/redefinir-senha?token=ruim' });

    await user.type(screen.getByLabelText('New Password'), 'novaSenha123');
    await user.type(screen.getByLabelText('Confirm new password'), 'novaSenha123');
    await user.click(screen.getByRole('button', { name: 'Save New Password' }));

    expect(await screen.findByText(/invalid or expired/i)).toBeInTheDocument();
  });
});
