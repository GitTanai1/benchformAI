import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MetaESequencia } from './MetaESequencia';
import { interviewApi } from '../api/interviewApi';
import type { Interview, MetaTreino } from '../types/interview';
import { diaLocal } from '../lib/progresso';

vi.mock('../api/interviewApi', () => ({
  interviewApi: { meta: vi.fn(), salvarMeta: vi.fn(), removerMeta: vi.fn() },
}));

function diasAtras(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

function treino(n: number): Interview {
  const fim = diasAtras(n).toISOString();
  return {
    id: `t-${n}`, stack: 'Java', nivel: 'pleno', status: 'FINALIZADA', totalPerguntas: 5,
    perguntasRespondidas: 5, criadoEm: fim, origem: 'TREINO', finalizadoEm: fim,
  };
}

function meta(o: Partial<MetaTreino> = {}): MetaTreino {
  const daqui5 = new Date();
  daqui5.setDate(daqui5.getDate() + 5);
  return {
    titulo: 'Entrevista na Acme', dataAlvo: diaLocal(daqui5), treinosAlvo: 4,
    criadoEm: diasAtras(3).toISOString(), lembretes: true, ...o,
  };
}

describe('MetaESequencia', () => {
  beforeEach(() => {
    vi.mocked(interviewApi.meta).mockReset().mockResolvedValue(null);
    vi.mocked(interviewApi.salvarMeta).mockReset();
    vi.mocked(interviewApi.removerMeta).mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => vi.clearAllMocks());

  it('mostra a sequência de dias e o convite para criar uma meta', async () => {
    render(<MetaESequencia treinos={[treino(0), treino(1), treino(4)]} />);

    expect(screen.getByText('days in a row', { exact: false })).toHaveTextContent('2 days in a row');
    expect(screen.getByText('Today\'s practice done, come back tomorrow to continue.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Set a goal' })).toBeInTheDocument();
  });

  it('cria uma meta pelo formulário', async () => {
    const user = userEvent.setup();
    const salva = meta();
    vi.mocked(interviewApi.salvarMeta).mockResolvedValue(salva);
    render(<MetaESequencia treinos={[]} />);

    await user.click(await screen.findByRole('button', { name: 'Set a goal' }));
    await user.type(screen.getByLabelText('Objective'), 'Entrevista na Acme');
    await user.type(screen.getByLabelText('Date'), salva.dataAlvo);
    await user.clear(screen.getByLabelText('Practice sessions by then'));
    await user.type(screen.getByLabelText('Practice sessions by then'), '4');

    expect(screen.getByLabelText(/Receive email reminders/)).toBeChecked();
    await user.click(screen.getByLabelText(/Receive email reminders/));
    await user.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(interviewApi.salvarMeta).toHaveBeenCalledWith({ titulo: 'Entrevista na Acme', dataAlvo: salva.dataAlvo, treinosAlvo: 4, lembretes: false });
    // Sem sequência ainda: a meta salva aparece na linha compacta.
    expect(await screen.findByText(/Entrevista na Acme in 5 days · 0 of 4 practice sessions/)).toBeInTheDocument();
  });

  it('sem sequência nem recorde, mostra a versão compacta de uma linha', async () => {
    vi.mocked(interviewApi.meta).mockResolvedValue(meta({ treinosAlvo: 3 }));
    render(<MetaESequencia treinos={[]} />);

    const linha = await screen.findByText(/0-day streak/);
    expect(linha.closest('p')).toHaveTextContent('0-day streak · Entrevista na Acme in 5 days · 0 of 3 practice sessions');
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    // Sem os 7 dias nem a barra do cartão completo.
    expect(screen.queryByRole('list', { name: 'Last 7 days' })).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('compacta sem meta convida a definir uma, e Editar abre o formulário completo', async () => {
    const user = userEvent.setup();
    vi.mocked(interviewApi.meta).mockResolvedValueOnce(null).mockResolvedValueOnce(meta());
    const { unmount } = render(<MetaESequencia treinos={[]} />);
    expect((await screen.findByText(/0-day streak/)).closest('p'))
      .toHaveTextContent('0-day streak · Complete a practice session to start a streak.');
    expect(screen.getByRole('button', { name: 'Set a goal' })).toBeInTheDocument();
    unmount();

    render(<MetaESequencia treinos={[]} />);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Objective')).toHaveValue('Entrevista na Acme');
  });

  it('mostra o progresso da meta com os treinos feitos depois de criá-la', async () => {
    vi.mocked(interviewApi.meta).mockResolvedValue(meta());
    render(<MetaESequencia treinos={[treino(0), treino(1), treino(10)]} />);

    expect(await screen.findByText('Entrevista na Acme')).toBeInTheDocument();
    expect(screen.getByText(/5 days/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Progress of the goal' })).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByText(/2 practice sessions left/)).toBeInTheDocument();
  });

  it('remove a meta', async () => {
    const user = userEvent.setup();
    vi.mocked(interviewApi.meta).mockResolvedValue(meta());
    render(<MetaESequencia treinos={[]} />);

    await user.click(await screen.findByRole('button', { name: 'Remove' }));

    expect(interviewApi.removerMeta).toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Set a goal' })).toBeInTheDocument();
  });
});
