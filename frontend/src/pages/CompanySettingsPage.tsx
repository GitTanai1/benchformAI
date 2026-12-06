import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { companyApi } from '../api/companyApi';
import { useCompany } from '../hooks/useCompany';
import { CompanyForm } from '../components/CompanyForm';
import { LogoEmpresa } from '../components/LogoEmpresa';
import { CorMarcaForm } from '../components/CorMarcaForm';
import { LogoUpload } from '../components/LogoUpload';
import { PerfilEmpresaForm } from '../components/PerfilEmpresaForm';
import { ErroCarga } from '../components/ErroCarga';
import { Carregando } from '../components/HintServidor';
import { formatarData } from '../lib/datas';

// "Configurações da empresa" (/empresa/configuracoes) — separada de "Minha
// conta" de propósito: aqui são os dados da EMPRESA, compartilhados pela
// equipe; lá, os dados pessoais do recrutador. Só ADMIN edita.
export function CompanySettingsPage() {
  const { company, carregando, semEmpresa, erro, recarregar, setCompany } = useCompany();
  const [salvo, setSalvo] = useState(false);

  if (carregando) return <div className="conta-page"><Carregando texto="Loading..." /></div>;
  if (semEmpresa) return <Navigate to="/" replace />;
  if (erro) return <div className="conta-page"><ErroCarga mensagem={erro} onTentar={recarregar} /></div>;
  if (!company) return null;

  const ehAdmin = company.meuPapel === 'ADMIN';

  return (
    <div className="conta-page">
      <div>
        <p className="painel-sobretitulo">Company Settings</p>
        <h1>{company.nome}</h1>
      </div>

      <section className="conta-secao">
        <h2>Logo</h2>
        {ehAdmin ? (
          <LogoUpload company={company} onAtualizada={setCompany} />
        ) : (
          <div className="logo-upload">
            <LogoEmpresa logoId={company.logoId} nome={company.nome} tamanho="grande" />
            <p className="painel-texto">Only administrators change the logo.</p>
          </div>
        )}
      </section>

      <section className="conta-secao">
        <h2>Brand color</h2>
        {!ehAdmin && <p className="painel-texto">Only administrators change the color of the brand.</p>}
        <CorMarcaForm
          company={company}
          somenteLeitura={!ehAdmin}
          onSalvar={async cor => setCompany(await companyApi.updateCorMarca(cor))}
        />
      </section>

      <section className="conta-secao">
        <h2>Company details</h2>
        {!ehAdmin && (
          <p className="painel-texto">Only administrators edit the company's data.</p>
        )}
        {salvo && <p className="aviso-sucesso" role="status">Company data updated.</p>}
        <CompanyForm
          nomeInicial={company.nome}
          cnpjInicial={company.cnpj}
          descricaoInicial={company.descricao}
          comDescricao
          rotuloBotao="Save changes"
          somenteLeitura={!ehAdmin}
          onSalvar={async (nome, cnpj, descricao) => {
            setSalvo(false);
            setCompany(await companyApi.update(nome, cnpj, descricao));
            setSalvo(true);
          }}
        />
      </section>

      <section className="conta-secao">
        <h2>Public profile</h2>
        <p className="painel-texto">
          {ehAdmin
            ? 'The candidates see this data in the invitation of the test, along with the text "About the company".'
            : 'Only administrators edit the public profile.'}
        </p>
        <PerfilEmpresaForm
          inicial={company.perfil}
          somenteLeitura={!ehAdmin}
          onSalvar={async perfil => setCompany(await companyApi.updatePerfil(perfil))}
        />
      </section>

      <section className="conta-secao">
        <h2>Summary</h2>
        <dl className="conta-detalhes">
          <div><dt>Members of the team</dt><dd>{company.totalMembros}</dd></div>
          <div><dt>Created on</dt><dd>{formatarData(company.criadoEm)}</dd></div>
        </dl>
      </section>
    </div>
  );
}
