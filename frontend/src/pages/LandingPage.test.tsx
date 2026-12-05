import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LandingPage } from './LandingPage';
import { renderWithProviders } from '../test-utils';

describe('LandingPage', () => {
  it('introduces Benchform and leads to workspace creation', () => {
    renderWithProviders(<LandingPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Measure skills. Review evidence.' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Create workspace' })[0]).toHaveAttribute('href', '/register');
    expect(screen.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/login');
  });

  it('explains the evidence workflow in three steps', () => {
    renderWithProviders(<LandingPage />);

    const passos = within(screen.getByRole('region', { name: 'How Benchform works' })).getAllByRole('listitem');
    expect(passos.map(p => within(p).getByRole('heading').textContent))
      .toEqual(['Compose an assessment', 'Collect evidence', 'Review with context']);
  });

  it('has an organization section and workspace call to action', () => {
    renderWithProviders(<LandingPage />);

    const empresas = screen.getByRole('region', { name: 'Evaluate consistently. Decide responsibly.' });
    expect(empresas).toHaveAttribute('id', 'empresas');
    expect(screen.getByRole('link', { name: 'Explore reviewer workflows →' })).toHaveAttribute('href', '#empresas');
    expect(within(empresas).getByRole('link', { name: 'Set up organization' }))
      .toHaveAttribute('href', '/register?perfil=empresa');
  });

  it('a ilustração do topo é decorativa (fora da árvore de acessibilidade)', () => {
    const { container } = renderWithProviders(<LandingPage />);

    expect(container.querySelector('.landing-ilustracao')).toHaveAttribute('aria-hidden', 'true');
  });
});
