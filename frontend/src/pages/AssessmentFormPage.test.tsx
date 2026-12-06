import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentFormPage } from './AssessmentFormPage';
import { renderWithProviders } from '../test-utils';
import { assessmentApi } from '../api/assessmentApi';
import type { Assessment } from '../types/interview';

const navigateSpy = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateSpy };
});

vi.mock('../api/assessmentApi', () => ({
  assessmentApi: { get: vi.fn(), create: vi.fn(), update: vi.fn() },
}));

function makeAssessment(o: Partial<Assessment> = {}): Assessment {
  return {
    id: 'as-1', titulo: 'Back-end Java', stack: 'Java', nivel: 'pleno', totalPerguntas: 8,
    descricaoVaga: null, perguntasFixas: [], status: 'ATIVO', aberto: true, editavel: true,
    criadoEm: '2026-10-01T00:00:00Z', expiraEm: '2027-01-01T00:00:00Z', criadoPor: 'Rita',
    convitesPendentes: 0, iniciados: 0, finalizados: 0, ...o,
  };
}

function renderNovo() {
  return renderWithProviders(<AssessmentFormPage />, { route: '/empresa/testes/novo', path: '/empresa/testes/novo' });
}

function renderEdicao() {
  return renderWithProviders(<AssessmentFormPage />, {
    route: '/empresa/testes/as-1/editar',
    path: '/empresa/testes/:id/editar',
  });
}

describe('AssessmentFormPage', () => {
  beforeEach(() => {
    navigateSpy.mockReset();
    vi.mocked(assessmentApi.get).mockReset();
    vi.mocked(assessmentApi.create).mockReset().mockResolvedValue(makeAssessment({ id: 'novo-1' }));
    vi.mocked(assessmentApi.update).mockReset();
  });
  afterEach(() => localStorage.clear());

  it('cria o teste com as perguntas fixas preenchidas (as em branco não vão) e abre o detalhe', async () => {
    const user = userEvent.setup();
    renderNovo();

    // Colar em vez de digitar: digitar tecla a tecla ~45 caracteres estourava os 5s do teste sob carga.
    const colar = async (label: string, texto: string) => {
      await user.click(screen.getByLabelText(label));
      await user.paste(texto);
    };
    await colar('Title', ' Back-end Java ');
    await colar('Stack', 'Java');
    await user.click(screen.getByRole('button', { name: '+ Add question' }));
    await colar('Fixed question 1', 'Fale de um projeto seu.');
    await user.click(screen.getByRole('button', { name: '+ Add question' }));
    await user.click(screen.getByRole('button', { name: 'Create assessment' }));

    await waitFor(() => expect(assessmentApi.create).toHaveBeenCalledWith({
      titulo: 'Back-end Java', stack: 'Java', nivel: 'junior', totalPerguntas: 8,
      descricaoVaga: null, perguntasFixas: ['Fale de um projeto seu.'],
    }));
    await waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/empresa/testes/novo-1', { replace: true, state: { sucesso: 'Test created.' } }));
  });

  it('edição: carrega os dados e salva com PUT', async () => {
    const user = userEvent.setup();
    vi.mocked(assessmentApi.get).mockResolvedValue(makeAssessment({ perguntasFixas: ['P fixa'] }));
    vi.mocked(assessmentApi.update).mockResolvedValue(makeAssessment());
    renderEdicao();

    expect(await screen.findByDisplayValue('Back-end Java')).toBeInTheDocument();
    expect(screen.getByDisplayValue('P fixa')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(assessmentApi.update).toHaveBeenCalledWith('as-1', expect.objectContaining({ perguntasFixas: ['P fixa'] }));
  });

  it('teste já iniciado não abre o formulário', async () => {
    vi.mocked(assessmentApi.get).mockResolvedValue(makeAssessment({ editavel: false }));
    renderEdicao();

    expect(await screen.findByText('This test can no longer be edited')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  describe('rascunho', () => {
    it('teste novo: recupera depois de recarregar e deixa descartar', async () => {
      const { unmount } = renderNovo();
      await userEvent.type(screen.getByLabelText('Title'), 'Vaga X');
      unmount();

      renderNovo();

      expect(screen.getByLabelText('Title')).toHaveValue('Vaga X');
      await userEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
      expect(screen.getByLabelText('Title')).toHaveValue('');
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('abrir sem preencher não cria rascunho', () => {
      const { unmount } = renderNovo();
      unmount();

      renderNovo();

      expect(screen.queryByRole('button', { name: 'Discard draft' })).not.toBeInTheDocument();
    });

    it('edição: o rascunho vem por cima do que está salvo', async () => {
      vi.mocked(assessmentApi.get).mockResolvedValue(makeAssessment());
      const { unmount } = renderEdicao();
      const titulo = await screen.findByLabelText('Title');
      await userEvent.type(titulo, ' editado');
      unmount();

      renderEdicao();

      expect(await screen.findByLabelText('Title')).toHaveValue('Back-end Java editado');
      await userEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
      expect(screen.getByLabelText('Title')).toHaveValue('Back-end Java');
    });

    it('salvar apaga o rascunho', async () => {
      const { unmount } = renderNovo();
      await userEvent.type(screen.getByLabelText('Title'), 'Vaga X');
      await userEvent.type(screen.getByLabelText('Stack'), 'Java');
      await userEvent.click(screen.getByRole('button', { name: 'Create assessment' }));
      await waitFor(() => expect(navigateSpy).toHaveBeenCalled());
      unmount();

      renderNovo();

      expect(screen.getByLabelText('Title')).toHaveValue('');
    });

    it('edição que falha ao carregar não apaga o rascunho e deixa tentar de novo', async () => {
      vi.mocked(assessmentApi.get).mockResolvedValueOnce(makeAssessment());
      const { unmount } = renderEdicao();
      await userEvent.type(await screen.findByLabelText('Title'), ' editado');
      unmount();

      vi.mocked(assessmentApi.get).mockRejectedValueOnce(new Error('Sem conexão'));
      renderEdicao();
      expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão');

      vi.mocked(assessmentApi.get).mockResolvedValueOnce(makeAssessment());
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(await screen.findByLabelText('Title')).toHaveValue('Back-end Java editado');
    });
  });
});
