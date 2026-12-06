import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './Layout';
import { companyApi } from '../api/companyApi';
import { ProtectedRoute } from './ProtectedRoute';
import { lerRascunho, salvarRascunho } from '../lib/rascunho';
import { renderWithProviders } from '../test-utils';

// Sessão de recrutador: o CompanyProvider busca a empresa pro selo do header.
vi.mock('../api/companyApi', () => ({
  companyApi: {
    get: vi.fn().mockResolvedValue({
      id: 'c1', nome: 'Acme', cnpj: null, criadoEm: null, meuPapel: 'ADMIN', totalMembros: 1,
    }),
  },
}));

const auth = { token: 'tok', nome: 'Guilherme' };

describe('Layout', () => {
  afterEach(() => localStorage.clear());

  it('always shows the Benchform AI brand', () => {
    renderWithProviders(<Layout><p>página</p></Layout>);
    expect(screen.getByText('Benchform AI')).toBeInTheDocument();
  });

  it('mostra o botão "Voltar" fora da home/login', () => {
    renderWithProviders(<Layout><p>página</p></Layout>, { route: '/conta', auth });
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  });

  it('não mostra "Voltar" na home nem no login', () => {
    const { unmount } = renderWithProviders(<Layout><p>x</p></Layout>, { route: '/' });
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<Layout><p>x</p></Layout>, { route: '/login' });
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('deslogado: "Entrar" e "Criar conta" no topo, e a página inicial mais larga', () => {
    const { container } = renderWithProviders(<Layout><p>x</p></Layout>, { route: '/' });

    const acesso = screen.getByRole('navigation', { name: 'Access' });
    expect(acesso).toContainElement(screen.getByRole('link', { name: 'Sign in' }));
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/register');
    expect(container.querySelector('.app-shell')).toHaveClass('pagina-inicial');
  });

  it('deslogado no login ou no cadastro: link para a página inicial no lugar do "Voltar"', () => {
    for (const route of ['/login', '/register']) {
      const { unmount } = renderWithProviders(<Layout><p>x</p></Layout>, { route });
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
      expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('fora do login e do cadastro, não mostra o link "Página inicial"', () => {
    renderWithProviders(<Layout><p>x</p></Layout>, { route: '/conta', auth });
    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
  });

  it('deslogado no login ou no cadastro: sem os atalhos de acesso no topo', () => {
    const { unmount } = renderWithProviders(<Layout><p>x</p></Layout>, { route: '/login' });
    expect(screen.queryByRole('navigation', { name: 'Access' })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<Layout><p>x</p></Layout>, { route: '/register' });
    expect(screen.queryByRole('navigation', { name: 'Access' })).not.toBeInTheDocument();
  });

  it('logado: sem os atalhos de acesso nem o layout largo da página inicial', () => {
    const { container } = renderWithProviders(<Layout><p>x</p></Layout>, { route: '/', auth });

    expect(screen.queryByRole('navigation', { name: 'Access' })).not.toBeInTheDocument();
    expect(container.querySelector('.app-shell')).not.toHaveClass('pagina-inicial');
  });

  it('deslogado: não mostra o menu de conta nem o link de currículo', () => {
    renderWithProviders(<Layout><p>página</p></Layout>);
    expect(screen.queryByRole('button', { name: 'Guilherme' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Review résumé' })).not.toBeInTheDocument();
  });

  it('logado: mostra o nome, a inicial no avatar e o link "Analisar currículo"', () => {
    renderWithProviders(<Layout><p>página</p></Layout>, { auth });

    expect(screen.getByText('Guilherme')).toBeInTheDocument();
    expect(screen.getByText('G')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review résumé' })).toHaveAttribute('href', '/curriculo');
  });

  it('recrutador: modo empresa com selo, nome da empresa e menu próprio, sem "Analisar currículo"', async () => {
    const { container } = renderWithProviders(<Layout><p>página</p></Layout>, { auth: { ...auth, tipo: 'RECRUTADOR' } });

    expect(container.querySelector('.app-shell')).toHaveClass('modo-empresa');
    expect(screen.getByText('Organization workspace')).toBeInTheDocument();
    expect(await screen.findByText('Acme')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Reviewers' })).toHaveAttribute('href', '/empresa/equipe');
    expect(screen.getByRole('link', { name: 'Organization' })).toHaveAttribute('href', '/empresa/configuracoes');
    expect(screen.queryByRole('link', { name: 'Review résumé' })).not.toBeInTheDocument();
  });

  it('recrutador: sem cor da marca, fica o verde-petróleo do CSS (nada inline)', async () => {
    const { container } = renderWithProviders(<Layout><p>página</p></Layout>, { auth: { ...auth, tipo: 'RECRUTADOR' } });

    await screen.findByText('Acme');
    expect((container.querySelector('.app-shell') as HTMLElement).style.getPropertyValue('--color-primary')).toBe('');
  });

  it('recrutador: com cor da marca, o modo empresa usa a cor da empresa', async () => {
    vi.mocked(companyApi.get).mockResolvedValueOnce({
      id: 'c1', nome: 'Acme', cnpj: null, criadoEm: null, meuPapel: 'ADMIN', totalMembros: 1, corMarca: '#1e3a8a',
    } as Awaited<ReturnType<typeof companyApi.get>>);
    const { container } = renderWithProviders(<Layout><p>página</p></Layout>, { auth: { ...auth, tipo: 'RECRUTADOR' } });

    await screen.findByText('Acme');
    const shell = container.querySelector('.app-shell') as HTMLElement;
    expect(shell.style.getPropertyValue('--color-primary')).toBe('#1e3a8a');
    expect(shell.style.getPropertyValue('--color-empresa-header')).not.toBe('');
  });

  it('candidato: sem modo empresa', () => {
    const { container } = renderWithProviders(<Layout><p>página</p></Layout>, { auth });

    expect(container.querySelector('.app-shell')).not.toHaveClass('modo-empresa');
    expect(screen.queryByText('Business mode')).not.toBeInTheDocument();
  });

  it('recrutador: o menu de conta separa as configurações pessoais das da empresa', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Layout><p>página</p></Layout>, { auth: { ...auth, tipo: 'RECRUTADOR' } });

    await user.click(screen.getByRole('button', { name: /Guilherme/ }));

    expect(screen.getByRole('menuitem', { name: 'My account' })).toHaveAttribute('href', '/conta');
    expect(screen.getByRole('menuitem', { name: 'Personal Settings' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Company Settings' }))
      .toHaveAttribute('href', '/empresa/configuracoes');
  });

  it('o menu de conta abre no clique e traz "Detalhes da conta", "Configurações" e "Sair"', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Layout><p>página</p></Layout>, { auth });

    // Fechado por padrão.
    expect(screen.queryByRole('menuitem', { name: 'Sign out' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Guilherme/ }));

    expect(screen.getByRole('menuitem', { name: 'Account details' })).toHaveAttribute('href', '/conta');
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute('href', '/conta?tab=config');
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('clicar em "Sair" desloga (limpa o localStorage e fecha o menu)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Layout><p>página</p></Layout>, { auth });

    await user.click(screen.getByRole('button', { name: /Guilherme/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(localStorage.getItem('token')).toBeNull();
    expect(screen.queryByRole('button', { name: /Guilherme/ })).not.toBeInTheDocument();
  });

  it('sair apaga os rascunhos, sem passar pelo ?voltar=', async () => {
    salvarRascunho('teste:novo', { titulo: 'x' });
    function Local() {
      const { pathname, search } = useLocation();
      return <p>em {pathname}{search}</p>;
    }
    renderWithProviders(
      <Layout>
        <Routes>
          <Route path="/conta" element={<ProtectedRoute><p>conta</p></ProtectedRoute>} />
          <Route path="/login" element={<Local />} />
        </Routes>
      </Layout>,
      { route: '/conta', auth },
    );

    await userEvent.click(screen.getByRole('button', { name: /Guilherme/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByText('em /login')).toBeInTheDocument();
    expect(lerRascunho('teste:novo')).toBeNull();
  });

  describe('botão de ajuda', () => {
    it('aparece para quem está logado', () => {
      renderWithProviders(<Layout><p>x</p></Layout>, { route: '/', auth });
      expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
    });

    it('não aparece sem login', () => {
      renderWithProviders(<Layout><p>x</p></Layout>, { route: '/login' });
      expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
    });

    it('some durante a entrevista, mas volta no relatório', () => {
      const { unmount } = renderWithProviders(<Layout><p>x</p></Layout>, { route: '/interview/abc', auth });
      expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
      unmount();
      renderWithProviders(<Layout><p>x</p></Layout>, { route: '/interview/abc/report', auth });
      expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
    });

    it('a conversa é apagada ao sair da conta', async () => {
      salvarRascunho('ajuda-chat', [{ papel: 'user', texto: 'oi' }]);
      const user = userEvent.setup();
      renderWithProviders(<Layout><p>x</p></Layout>, { route: '/', auth });

      await user.click(screen.getByRole('button', { name: 'Guilherme' }));
      await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

      expect(lerRascunho('ajuda-chat')).toBeNull();
    });
  });
});
