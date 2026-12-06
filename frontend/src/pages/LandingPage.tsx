import { Link } from 'react-router-dom';
import { Icone } from '../components/Icone';
import type { NomeIcone } from '../components/Icone';

// Página inicial pública (v1.4, item 1): o que quem chega em "/" sem estar
// logado vê. Candidato em primeiro plano (decisão do usuário), com uma seção
// própria para empresas mais abaixo. Sem capturas de tela de propósito: a
// ilustração do topo é HTML e não fica desatualizada quando as telas mudam.
//
// Tudo o que está escrito aqui existe no app; ao mudar um recurso, confira o texto.

const PASSOS: { titulo: string; texto: string; icone: NomeIcone }[] = [
  {
    titulo: 'Compose an assessment',
    texto: 'Select versioned technical questions, competencies, and difficulty levels for the role.',
    icone: 'vaga',
  },
  {
    titulo: 'Collect evidence',
    texto: 'Candidates work through objective, explanation, debugging, and coding questions in one secure workspace.',
    icone: 'conversa',
  },
  {
    titulo: 'Review with context',
    texto: 'Compare deterministic scores, response evidence, and reviewer decisions without automated rejection.',
    icone: 'relatorio',
  },
];

const RECURSOS: { titulo: string; texto: string; icone: NomeIcone }[] = [
  {
    titulo: 'Evidence-first reports',
    texto: 'Every score can be traced to a published question version and a captured response.',
    icone: 'microfone',
  },
  {
    titulo: 'Versioned question bank',
    texto: 'Build reusable technical questions without changing an assessment that has already been published.',
    icone: 'alvo',
  },
  {
    titulo: 'Competency scoring',
    texto: 'Use weighted rubrics and partial credit to turn technical evidence into a clear review queue.',
    icone: 'evolucao',
  },
  {
    titulo: 'Human review controls',
    texto: 'Reviewers can contextualize evidence and justify an override with an audit trail.',
    icone: 'relatorio',
  },
  {
    titulo: 'Candidate privacy',
    texto: 'Candidate reports remain scoped to the authorized organization and assessment team.',
    icone: 'curriculo',
  },
  {
    titulo: 'Candidate invitations',
    texto: 'Expiring invitations, server-enforced deadlines, and a clear submission lifecycle.',
    icone: 'convite',
  },
];

const PARA_EMPRESAS: { titulo: string; texto: string; icone: NomeIcone }[] = [
  {
    titulo: 'Role-specific assessments',
    texto: 'Compose a published assessment once and use the same controlled evidence model for every candidate.',
    icone: 'vaga',
  },
  {
    titulo: 'Controlled invitations',
    texto: 'Invite candidates through expiring links with a clear deadline and submission state.',
    icone: 'convite',
  },
  {
    titulo: 'Comparable evidence',
    texto: 'Review deterministic scores and evidence alongside human reviewer decisions.',
    icone: 'resultados',
  },
  {
    titulo: 'Role-based review',
    texto: 'Keep recruiter, candidate, and technical reviewer permissions distinct.',
    icone: 'equipe',
  },
  {
    titulo: 'Organization workspace',
    texto: 'Keep your assessment inventory, reviewers, and candidate evidence in one organization boundary.',
    icone: 'marca',
  },
];

export function LandingPage() {
  return (
    <div className="landing">
      <section className="landing-hero">
        <div className="landing-hero-texto">
          <p className="landing-sobretitulo">Engineering assessment platform</p>
          <h1>Measure skills. Review evidence.</h1>
          <p className="landing-lead">
            Benchform AI gives engineering teams a structured way to assess technical skills,
            preserve the evidence, and make human-reviewed decisions.
          </p>
          <div className="landing-acoes">
            <Link to="/register" className="botao-link landing-cta">Create workspace</Link>
            <Link to="/login" className="botao-link botao-link-secundario">Sign in</Link>
          </div>
          <a href="#empresas" className="landing-link-empresa">Explore reviewer workflows →</a>
        </div>
        <IlustracaoEntrevista />
      </section>

      <section className="landing-secao" aria-labelledby="como-funciona">
        <h2 id="como-funciona">How Benchform works</h2>
        <ol className="landing-passos">
          {PASSOS.map((passo, i) => (
            <li key={passo.titulo} className="landing-card">
              <span className="landing-passo-numero" aria-hidden="true">{i + 1}</span>
              <span className="landing-icone"><Icone nome={passo.icone} /></span>
              <h3>{passo.titulo}</h3>
              <p>{passo.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-secao" aria-labelledby="recursos">
        <h2 id="recursos">Built for technical evidence</h2>
        <ul className="landing-grade">
          {RECURSOS.map(recurso => (
            <li key={recurso.titulo} className="landing-card">
              <span className="landing-icone"><Icone nome={recurso.icone} /></span>
              <h3>{recurso.titulo}</h3>
              <p>{recurso.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="empresas" className="landing-secao landing-empresas" aria-labelledby="titulo-empresas">
        <div className="landing-empresas-cabecalho">
          <p className="landing-sobretitulo">For engineering teams</p>
          <h2 id="titulo-empresas">Evaluate consistently. Decide responsibly.</h2>
          <p className="landing-lead">
            Publish a versioned assessment, invite candidates, and review comparable evidence
            with your technical team.
          </p>
        </div>
        <ul className="landing-grade">
          {PARA_EMPRESAS.map(item => (
            <li key={item.titulo} className="landing-card">
              <span className="landing-icone"><Icone nome={item.icone} /></span>
              <h3>{item.titulo}</h3>
              <p>{item.texto}</p>
            </li>
          ))}
        </ul>
        <div className="landing-acoes">
          <Link to="/register?perfil=empresa" className="botao-link">Set up organization</Link>
        </div>
      </section>

      <section className="landing-final" aria-labelledby="chamada-final">
        <h2 id="chamada-final">Make every technical review defensible.</h2>
        <p>Start a Benchform workspace and build your first evidence-based assessment.</p>
        <Link to="/register" className="botao-link landing-cta">Create workspace</Link>
      </section>

      <footer className="landing-rodape">
        <span>© {new Date().getFullYear()} Benchform AI</span>
        <nav aria-label="Footer">
          <Link to="/login">Sign in</Link>
          <Link to="/register">Create workspace</Link>
          <a href="#empresas">For teams</a>
        </nav>
      </footer>
    </div>
  );
}

// Uma entrevista em miniatura, feita de HTML: decorativa (o texto da página
// já diz o que ela mostra), por isso fica fora da árvore de acessibilidade.
function IlustracaoEntrevista() {
  return (
    <div className="landing-ilustracao" aria-hidden="true">
      <div className="landing-mock">
        <div className="landing-mock-topo">
          <span>Java · Backend</span>
          <span>Question 3 of 8</span>
        </div>
        <div className="landing-mock-msg landing-mock-ia">
          Which Stream operation preserves the original collection?
        </div>
        <div className="landing-mock-msg landing-mock-voce">
          <span className="landing-mock-audio"><Icone nome="microfone" tamanho={14} /> 0:42</span>
          I would use a non-mutating transformation and explain the trade-off...
        </div>
      </div>
      <div className="landing-mock-nota">
        <div>
          <span className="landing-mock-rotulo">Evidence score</span>
          <strong>84</strong>
        </div>
        <ul>
          <li className="landing-chip-forte"><Icone nome="check" tamanho={14} /> Performance</li>
          <li className="landing-chip-melhorar">Assessment review</li>
        </ul>
      </div>
    </div>
  );
}
