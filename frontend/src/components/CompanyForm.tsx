import { useState } from 'react';
import type { FormEvent } from 'react';
import { CampoErro } from './CampoErro';
import { formatCnpj, isValidCnpj, onlyDigitsCnpj } from '../lib/cnpj';

// Nome + CNPJ (opcional) da empresa. Usado pra criar uma empresa nova (quem
// ficou sem) e pra editar a atual (Configurações da empresa). `somenteLeitura`
// é o caso do RECRUTADOR comum: vê os dados, não edita. `comDescricao` mostra
// também a descrição da empresa (só na edição), que o candidato vê no convite.
export function CompanyForm({
  nomeInicial = '',
  cnpjInicial = null,
  descricaoInicial = null,
  comDescricao = false,
  rotuloBotao,
  somenteLeitura = false,
  onSalvar,
}: {
  nomeInicial?: string;
  cnpjInicial?: string | null;
  descricaoInicial?: string | null;
  comDescricao?: boolean;
  rotuloBotao: string;
  somenteLeitura?: boolean;
  onSalvar: (nome: string, cnpj: string | undefined, descricao: string) => Promise<void>;
}) {
  const [nome, setNome] = useState(nomeInicial);
  const [cnpj, setCnpj] = useState(cnpjInicial ? formatCnpj(cnpjInicial) : '');
  const [descricao, setDescricao] = useState(descricaoInicial ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [erroCnpj, setErroCnpj] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (cnpj !== '' && !isValidCnpj(cnpj)) {
      setErroCnpj('Invalid CNPJ. Check the numbers or leave the field blank.');
      return;
    }
    setSalvando(true);
    try {
      await onSalvar(nome.trim(), cnpj === '' ? undefined : onlyDigitsCnpj(cnpj), descricao.trim());
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error saving company');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="form-empresa" onSubmit={handleSubmit}>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <label>
        Company name
        <input
          type="text"
          value={nome}
          onChange={e => setNome(e.target.value)}
          required
          readOnly={somenteLeitura}
        />
      </label>
      <label>
        CNPJ (optional)
        <input
          type="text"
          inputMode="numeric"
          value={cnpj}
          onChange={e => { setCnpj(formatCnpj(e.target.value)); setErroCnpj(null); }}
          placeholder="00.000.000/0000-00"
          maxLength={18}
          readOnly={somenteLeitura}
          aria-invalid={Boolean(erroCnpj)}
        />
        <CampoErro mensagem={erroCnpj} />
      </label>
      {comDescricao && (
        <label>
          About the company (optional)
          <span className="curriculo-hint">The candidates see this text in the invitation of the test.</span>
          <textarea
            value={descricao}
            onChange={e => setDescricao(e.target.value)}
            placeholder="What the company does, culture, what the team is like..."
            rows={4}
            maxLength={2000}
            readOnly={somenteLeitura}
          />
        </label>
      )}
      {!somenteLeitura && (
        <button type="submit" disabled={salvando}>
          {salvando ? 'Saving...' : rotuloBotao}
        </button>
      )}
    </form>
  );
}
