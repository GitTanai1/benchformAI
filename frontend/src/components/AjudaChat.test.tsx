import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AjudaChat } from './AjudaChat';
import { supportApi } from '../api/supportApi';
import { ApiError } from '../api/client';
import { lerRascunho, salvarRascunho } from '../lib/rascunho';

vi.mock('../api/supportApi', async importOriginal => ({
  ...(await importOriginal<typeof import('../api/supportApi')>()),
  supportApi: { conversar: vi.fn() },
}));

const conversar = vi.mocked(supportApi.conversar);

function responderCom(...pedacos: string[]) {
  conversar.mockImplementation(async (_m, _h, onDelta) => {
    pedacos.forEach(p => onDelta(p));
  });
}


// A mensagem final da conversa (com o prefixo do leitor de tela). O texto
// também aparece na região aria-live e na bolha de streaming, por isso não
// dá para usar findByText.
async function respostaNaConversa(texto: string) {
  await waitFor(() => expect(document.querySelector('.ajuda-conversa')).toHaveTextContent(`Help: ${texto}`));
}
async function abrir() {
  const user = userEvent.setup();
  render(<AjudaChat tipo="CANDIDATO" />);
  await user.click(screen.getByRole('button', { name: 'Help' }));
  return user;
}

describe('AjudaChat', () => {
  beforeEach(() => { conversar.mockReset(); });

  it('abre como diálogo, com o foco no campo e sugestões do tipo de conta', async () => {
    await abrir();

    expect(screen.getByRole('dialog', { name: 'Help' })).toBeInTheDocument();
    expect(screen.getByLabelText('Your question')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Where do I see the company tests?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('recrutador vê outras sugestões', async () => {
    const user = userEvent.setup();
    render(<AjudaChat tipo="RECRUTADOR" />);
    await user.click(screen.getByRole('button', { name: 'Help' }));

    expect(screen.getByRole('button', { name: 'How do I add someone to the team?' })).toBeInTheDocument();
  });

  it('envia com Enter, mostra a resposta e anuncia quando termina', async () => {
    responderCom('Abra a aba', ' "Convites".');
    const user = await abrir();

    await user.type(screen.getByLabelText('Your question'), 'Onde vejo meus convites?{Enter}');

    await respostaNaConversa('Abra a aba "Convites".');
    expect(screen.getByText('Onde vejo meus convites?')).toBeInTheDocument();
    expect(conversar).toHaveBeenCalledWith('Onde vejo meus convites?', [], expect.any(Function), expect.any(AbortSignal));
    expect(screen.getByLabelText('Your question')).toHaveValue('');
    // Região aria-live recebe a resposta inteira.
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent('Abra a aba "Convites".');
  });

  it('Shift+Enter quebra a linha em vez de enviar', async () => {
    const user = await abrir();

    await user.type(screen.getByLabelText('Your question'), 'linha 1{Shift>}{Enter}{/Shift}linha 2');

    expect(conversar).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Your question')).toHaveValue('linha 1\nlinha 2');
  });

  it('clicar numa sugestão envia a pergunta', async () => {
    responderCom('Na aba "Convites".');
    const user = await abrir();

    await user.click(screen.getByRole('button', { name: 'Where do I see the company tests?' }));

    await respostaNaConversa('Na aba "Convites".');
    expect(conversar.mock.calls[0][0]).toBe('Where do I see the company tests?');
  });

  it('manda a conversa anterior como histórico e a guarda na aba', async () => {
    responderCom('Resposta 1');
    const user = await abrir();
    await user.type(screen.getByLabelText('Your question'), 'Pergunta 1{Enter}');
    await respostaNaConversa('Resposta 1');

    responderCom('Resposta 2');
    await user.type(screen.getByLabelText('Your question'), 'Pergunta 2{Enter}');
    await respostaNaConversa('Resposta 2');

    expect(conversar.mock.calls[1][1]).toEqual([
      { papel: 'user', texto: 'Pergunta 1' },
      { papel: 'assistant', texto: 'Resposta 1' },
    ]);
    expect(lerRascunho('ajuda-chat')).toHaveLength(4);
  });

  it('recupera a conversa guardada e "Limpar conversa" apaga', async () => {
    salvarRascunho('ajuda-chat', [
      { papel: 'user', texto: 'Pergunta antiga' },
      { papel: 'assistant', texto: 'Resposta antiga' },
    ]);
    const user = await abrir();

    expect(screen.getByText('Resposta antiga')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear Chat' }));

    expect(screen.queryByText('Resposta antiga')).not.toBeInTheDocument();
    expect(lerRascunho('ajuda-chat')).toBeNull();
  });

  it('falha mostra o erro e "Tentar de novo" reenvia a mesma pergunta', async () => {
    conversar.mockRejectedValueOnce(new Error('I couldn\'t answer that right now.'));
    const user = await abrir();
    await user.type(screen.getByLabelText('Your question'), 'Como troco a senha?{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('I couldn\'t answer that right now.');
    // A pergunta sem resposta sai da conversa, para não ir duplicada no histórico.
    expect(screen.queryByText('Como troco a senha?')).not.toBeInTheDocument();

    responderCom('Em "Minha conta".');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await respostaNaConversa('Em "Minha conta".');
    expect(conversar).toHaveBeenLastCalledWith('Como troco a senha?', [], expect.any(Function), expect.any(AbortSignal));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('429 vira mensagem de esperar um minuto', async () => {
    conversar.mockRejectedValueOnce(new ApiError('Muitas requisições.', 429, 'RATE_LIMITED'));
    const user = await abrir();
    await user.type(screen.getByLabelText('Your question'), 'oi{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('Wait a minute');
  });

  it('não deixa enviar enquanto responde', async () => {
    let terminar: () => void = () => {};
    conversar.mockImplementation(() => new Promise<void>(r => { terminar = r; }));
    const user = await abrir();
    await user.type(screen.getByLabelText('Your question'), 'primeira{Enter}');
    await user.type(screen.getByLabelText('Your question'), 'segunda');

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    terminar();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled());
    expect(conversar).toHaveBeenCalledTimes(1);
  });

  it('Esc fecha e devolve o foco ao botão', async () => {
    const user = await abrir();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
  });

  it('Tab fica preso dentro do painel', async () => {
    const user = await abrir();
    const fechar = screen.getByRole('button', { name: 'Close Help' });

    // O último focável é o campo (o Enviar está desabilitado sem texto).
    expect(screen.getByLabelText('Your question')).toHaveFocus();
    await user.tab();
    expect(fechar).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByLabelText('Your question')).toHaveFocus();
  });
});
