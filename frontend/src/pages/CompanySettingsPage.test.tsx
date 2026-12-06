import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CompanySettingsPage } from './CompanySettingsPage';
import { renderWithProviders } from '../test-utils';
import { companyApi } from '../api/companyApi';
import { ApiError } from '../api/client';
import { ImagemInvalida, prepararImagem } from '../lib/imagem';
import type { Company } from '../types/interview';

vi.mock('../api/companyApi', () => ({
  companyApi: { get: vi.fn(), update: vi.fn(), updatePerfil: vi.fn(), uploadLogo: vi.fn(), removeLogo: vi.fn(), updateCorMarca: vi.fn() },
}));

// O jsdom não tem canvas: a redução da imagem fica de fora, só o fluxo da tela é testado.
vi.mock('../lib/imagem', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/imagem')>();
  return { ...actual, prepararImagem: vi.fn() };
});

const acme: Company = {
  id: 'c1', nome: 'Acme', cnpj: '11222333000181', criadoEm: '2026-10-01T10:00:00Z', descricao: null, meuPapel: 'ADMIN', totalMembros: 4,
};

function render() {
  return renderWithProviders(<CompanySettingsPage />, { auth: { token: 'tok', nome: 'Ana', tipo: 'RECRUTADOR' } });
}

describe('CompanySettingsPage', () => {
  beforeEach(() => {
    vi.mocked(companyApi.get).mockReset().mockResolvedValue(acme);
    vi.mocked(companyApi.update).mockReset();
    vi.mocked(companyApi.updatePerfil).mockReset();
    vi.mocked(companyApi.uploadLogo).mockReset();
    vi.mocked(companyApi.removeLogo).mockReset();
    vi.mocked(companyApi.updateCorMarca).mockReset();
    vi.mocked(prepararImagem).mockReset();
  });
  afterEach(() => localStorage.clear());

  it('admin edita nome e CNPJ; o título (e o header) já mostram o nome novo', async () => {
    const user = userEvent.setup();
    vi.mocked(companyApi.update).mockResolvedValue({ ...acme, nome: 'Acme Brasil' });
    render();

    const nome = await screen.findByLabelText('Company name');
    expect(screen.getByLabelText('CNPJ (optional)')).toHaveValue('11.222.333/0001-81');
    await user.clear(nome);
    await user.type(nome, 'Acme Brasil');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(companyApi.update).toHaveBeenCalledWith('Acme Brasil', '11222333000181', '');
    expect(await screen.findByRole('heading', { name: 'Acme Brasil' })).toBeInTheDocument();
    expect(screen.getByText('Company data updated.')).toBeInTheDocument();
  });

  it('recrutador comum vê os dados sem poder editar', async () => {
    vi.mocked(companyApi.get).mockResolvedValue({ ...acme, meuPapel: 'RECRUTADOR' });
    render();

    expect(await screen.findByLabelText('Company name')).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    expect(screen.getByText('Only administrators edit the company\'s data.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload logo' })).not.toBeInTheDocument();
    expect(screen.getByText('Only administrators change the logo.')).toBeInTheDocument();
  });

  describe('perfil público', () => {
    it('admin salva o perfil; vazio vai como null', async () => {
      const user = userEvent.setup();
      vi.mocked(companyApi.get).mockResolvedValue({
        ...acme, perfil: { site: null, setor: 'Varejo', tamanho: null, cidade: null },
      });
      vi.mocked(companyApi.updatePerfil).mockImplementation(async p => ({ ...acme, perfil: p }));
      render();

      expect(await screen.findByLabelText('Sector (optional)')).toHaveValue('Varejo');
      await user.type(screen.getByLabelText('Website (optional)'), 'acme.com.br');
      await user.selectOptions(screen.getByLabelText('Company size (optional)'), 'ATE_10');
      await user.clear(screen.getByLabelText('Sector (optional)'));
      await user.click(screen.getByRole('button', { name: 'Save Profile' }));

      expect(companyApi.updatePerfil).toHaveBeenCalledWith({
        site: 'acme.com.br', setor: null, tamanho: 'ATE_10', cidade: null,
      });
      expect(await screen.findByText('Public profile updated.')).toBeInTheDocument();
    });

    it('site recusado pelo servidor aparece junto do campo', async () => {
      const user = userEvent.setup();
      vi.mocked(companyApi.updatePerfil).mockRejectedValue(
        new ApiError('Invalid website. Use an address like https://suaempresa.com.br.', 400, 'COMPANY_SITE_INVALID'),
      );
      render();

      const site = await screen.findByLabelText('Website (optional)');
      await user.type(site, 'javascript:alert(1)');
      await user.click(screen.getByRole('button', { name: 'Save Profile' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid website');
      expect(screen.getByLabelText(/Website \(optional\)/)).toHaveAttribute('aria-invalid', 'true');
    });

    it('recrutador comum vê o perfil sem poder editar', async () => {
      vi.mocked(companyApi.get).mockResolvedValue({ ...acme, meuPapel: 'RECRUTADOR' });
      render();

      expect(await screen.findByLabelText('Website (optional)')).toHaveAttribute('readonly');
      expect(screen.getByLabelText('Company size (optional)')).toBeDisabled();
      expect(screen.queryByRole('button', { name: 'Save Profile' })).not.toBeInTheDocument();
    });
  });

  describe('logo', () => {
    const arquivo = () => new File(['x'], 'logo.png', { type: 'image/png' });

    it('admin envia a logo reduzida e ela aparece no lugar da inicial', async () => {
      const user = userEvent.setup();
      const reduzida = new Blob(['r'], { type: 'image/webp' });
      vi.mocked(prepararImagem).mockResolvedValue(reduzida);
      vi.mocked(companyApi.uploadLogo).mockResolvedValue({ ...acme, logoId: 'img-1' });
      const { container } = render();

      await screen.findByRole('button', { name: 'Upload logo' });
      await user.upload(screen.getByTestId('logo-arquivo'), arquivo());

      expect(companyApi.uploadLogo).toHaveBeenCalledWith(reduzida);
      expect(await screen.findByText('Company logo updated.')).toBeInTheDocument();
      expect(container.querySelector('img.logo-empresa')?.getAttribute('src')).toMatch(/\/images\/img-1$/);
      expect(screen.getByRole('button', { name: 'Swap soon' })).toBeInTheDocument();
    });

    it('imagem recusada mostra o erro e não envia nada', async () => {
      const user = userEvent.setup();
      vi.mocked(prepararImagem).mockRejectedValue(new ImagemInvalida('Format not accepted. Use PNG, JPEG or WebP.'));
      render();

      await screen.findByRole('button', { name: 'Upload logo' });
      await user.upload(screen.getByTestId('logo-arquivo'), arquivo());

      expect(await screen.findByRole('alert')).toHaveTextContent('Format not accepted');
      expect(companyApi.uploadLogo).not.toHaveBeenCalled();
    });

    it('admin remove a logo e volta a inicial', async () => {
      const user = userEvent.setup();
      vi.mocked(companyApi.get).mockResolvedValue({ ...acme, logoId: 'img-1' });
      vi.mocked(companyApi.removeLogo).mockResolvedValue({ ...acme, logoId: null });
      const { container } = render();

      await user.click(await screen.findByRole('button', { name: 'Remove logo' }));

      expect(await screen.findByText('Company logo removed.')).toBeInTheDocument();
      expect(container.querySelector('img.logo-empresa')).toBeNull();
      expect(screen.getByRole('button', { name: 'Upload logo' })).toBeInTheDocument();
    });
  });

  describe('cor da marca', () => {
    it('admin digita a cor, vê o aviso de ajuste e salva normalizada', async () => {
      const user = userEvent.setup();
      vi.mocked(companyApi.updateCorMarca).mockResolvedValue({ ...acme, corMarca: '#ffeb3b' });
      render();

      const campo = await screen.findByLabelText('Colour code');
      await user.clear(campo);
      await user.type(campo, '#FFEB3B');

      expect(screen.getByText(/too light/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Save Color' }));

      expect(companyApi.updateCorMarca).toHaveBeenCalledWith('#ffeb3b');
      expect(await screen.findByText('Brand color saved.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove color' })).toBeInTheDocument();
    });

    it('cor inválida não deixa salvar', async () => {
      const user = userEvent.setup();
      render();

      const campo = await screen.findByLabelText('Colour code');
      await user.clear(campo);
      await user.type(campo, '#12');

      expect(campo).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Use the #RRGGBB format, as #0f766e.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save Color' })).toBeDisabled();
    });

    it('admin remove a cor', async () => {
      const user = userEvent.setup();
      vi.mocked(companyApi.get).mockResolvedValue({ ...acme, corMarca: '#1e3a8a' });
      vi.mocked(companyApi.updateCorMarca).mockResolvedValue({ ...acme, corMarca: null });
      render();

      await user.click(await screen.findByRole('button', { name: 'Remove color' }));

      expect(companyApi.updateCorMarca).toHaveBeenCalledWith(null);
      expect(await screen.findByText('Brand color removed.')).toBeInTheDocument();
    });

    it('recrutador comum só vê a cor atual', async () => {
      vi.mocked(companyApi.get).mockResolvedValue({ ...acme, meuPapel: 'RECRUTADOR', corMarca: '#1e3a8a' });
      render();

      expect(await screen.findByText('#1e3a8a')).toBeInTheDocument();
      expect(screen.queryByLabelText('Colour code')).not.toBeInTheDocument();
    });
  });
});
