import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { assessmentApi } from '../api/assessmentApi';
import { ErroCarga } from '../components/ErroCarga';
import { Carregando } from '../components/HintServidor';
import { apagarRascunho, lerRascunho, salvarRascunho } from '../lib/rascunho';

interface DadosForm {
  titulo: string;
  stack: string;
  nivel: string;
  totalPerguntas: number;
  descricaoVaga: string;
  perguntasFixas: string[];
}

const FORM_VAZIO: DadosForm = {
  titulo: '', stack: '', nivel: 'junior', totalPerguntas: 8, descricaoVaga: '', perguntasFixas: [],
};

// Criar (/empresa/testes/novo) ou editar (/empresa/testes/:id/editar) um teste.
// Mesmos limites do treino: de 5 a 15 perguntas. As perguntas fixas são
// opcionais, cabem no máximo totalPerguntas delas e vêm antes das da IA.
// Depois que um candidato começa, o teste não pode mais ser editado.
export function AssessmentFormPage() {
  const { id } = useParams<{ id: string }>();
  const editando = Boolean(id);
  const navigate = useNavigate();

  // Teste novo: o rascunho já vale no primeiro render. Edição: só depois de
  // carregar o teste, ver o useEffect abaixo.
  const chaveRascunho = `teste:${id ?? 'novo'}`;
  const [rascunho] = useState(() => lerRascunho<DadosForm>(chaveRascunho));
  const inicial = !id && rascunho ? rascunho : FORM_VAZIO;
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [stack, setStack] = useState(inicial.stack);
  const [nivel, setNivel] = useState(inicial.nivel);
  const [totalPerguntas, setTotalPerguntas] = useState(inicial.totalPerguntas);
  const [descricaoVaga, setDescricaoVaga] = useState(inicial.descricaoVaga);
  const [perguntasFixas, setPerguntasFixas] = useState(inicial.perguntasFixas);
  // O que está salvo no servidor: igual a isto, não há o que guardar.
  const [original, setOriginal] = useState(FORM_VAZIO);
  const [rascunhoRecuperado, setRascunhoRecuperado] = useState(!id && rascunho !== null);
  const [carregando, setCarregando] = useState(editando);
  const [bloqueado, setBloqueado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!id) return;
    setErro(null);
    setCarregando(true);
    assessmentApi.get(id)
      .then(teste => {
        const salvo: DadosForm = {
          titulo: teste.titulo,
          stack: teste.stack,
          nivel: teste.nivel,
          totalPerguntas: teste.totalPerguntas,
          descricaoVaga: teste.descricaoVaga ?? '',
          perguntasFixas: teste.perguntasFixas,
        };
        setOriginal(salvo);
        setBloqueado(!teste.editavel);
        if (rascunho && teste.editavel) {
          preencher(rascunho);
          setRascunhoRecuperado(true);
        } else {
          preencher(salvo);
          apagarRascunho(chaveRascunho);
        }
      })
      .catch(err => setErro(err instanceof Error ? err.message : 'Error loading test'))
      .finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, tentativa]);

  const dadosAtuais: DadosForm = { titulo, stack, nivel, totalPerguntas, descricaoVaga, perguntasFixas };
  const dadosJson = JSON.stringify(dadosAtuais);
  const originalJson = JSON.stringify(original);
  // Edição que não carregou: o formulário está vazio, e isso não é um rascunho.
  const testeCarregado = !id || original !== FORM_VAZIO;
  useEffect(() => {
    if (carregando || bloqueado || !testeCarregado) return;
    if (dadosJson === originalJson) apagarRascunho(chaveRascunho);
    else salvarRascunho(chaveRascunho, JSON.parse(dadosJson));
  }, [carregando, bloqueado, testeCarregado, dadosJson, originalJson, chaveRascunho]);

  function preencher(dados: DadosForm) {
    setTitulo(dados.titulo);
    setStack(dados.stack);
    setNivel(dados.nivel);
    setTotalPerguntas(dados.totalPerguntas);
    setDescricaoVaga(dados.descricaoVaga);
    setPerguntasFixas(dados.perguntasFixas);
  }

  function descartarRascunho() {
    preencher(original);
    setRascunhoRecuperado(false);
  }

  // "+ Adicionar pergunta" leva o foco pro campo novo — senão ele ficava no
  // botão, e cada espaço digitado em seguida apertava o botão de novo.
  const camposPergunta = useRef<(HTMLTextAreaElement | null)[]>([]);
  const focarUltima = useRef(false);
  useEffect(() => {
    if (!focarUltima.current) return;
    focarUltima.current = false;
    camposPergunta.current[perguntasFixas.length - 1]?.focus();
  }, [perguntasFixas.length]);

  function adicionarPergunta() {
    focarUltima.current = true;
    setPerguntasFixas(lista => [...lista, '']);
  }

  function alterarPergunta(indice: number, texto: string) {
    setPerguntasFixas(lista => lista.map((p, i) => (i === indice ? texto : p)));
  }

  function removerPergunta(indice: number) {
    setPerguntasFixas(lista => lista.filter((_, i) => i !== indice));
  }

  // Diminuir o total abaixo da quantidade de fixas deixaria o teste inválido
  // (o backend recusa) — o slider não desce além disso.
  const minimoPerguntas = Math.max(5, perguntasFixas.length);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);
    const dados = {
      titulo: titulo.trim(),
      stack: stack.trim(),
      nivel,
      totalPerguntas,
      descricaoVaga: descricaoVaga.trim() || null,
      // Campo em branco é só uma pergunta que a pessoa adicionou e não usou.
      perguntasFixas: perguntasFixas.map(p => p.trim()).filter(p => p !== ''),
    };
    try {
      const teste = id ? await assessmentApi.update(id, dados) : await assessmentApi.create(dados);
      apagarRascunho(chaveRascunho);
      navigate(`/empresa/testes/${teste.id}`, {
        replace: true,
        state: { sucesso: id ? 'Test is up to date.' : 'Test created.' },
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Error saving test');
      setSalvando(false);
    }
  }

  if (carregando) return <div className="equipe-page"><Carregando texto="Loading assessment..." /></div>;

  if (!testeCarregado) {
    return (
      <div className="equipe-page">
        <ErroCarga mensagem={erro ?? 'Error loading test'} onTentar={() => setTentativa(t => t + 1)} />
      </div>
    );
  }

  if (bloqueado) {
    return (
      <div className="equipe-page">
        <section className="painel-card">
          <h1>This test can no longer be edited</h1>
          <p className="painel-texto">
            This assessment cannot be edited after a candidate starts, or after it is archived or expires. Create a new assessment if you need another version.
          </p>
          <Link to={`/empresa/testes/${id}`}>Back to assessment</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="equipe-page">
      <header className="equipe-cabecalho">
        <p className="painel-sobretitulo">Interview assessments</p>
        <h1>{editando ? 'Edit assessment' : 'New assessment'}</h1>
        <p className="painel-texto">
          The test is worth 3 months from creation. As long as no candidate starts, you can edit it.
        </p>
      </header>

      <form className="painel-card form-teste" onSubmit={handleSubmit}>
        {rascunhoRecuperado && (
          <div className="aviso aviso-rascunho" role="status">
            <span>We recovered what you had filled out.</span>
            <button type="button" className="botao-secundario" onClick={descartarRascunho}>
              Discard draft
            </button>
          </div>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <label>
          Title
          <input
            type="text"
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            placeholder="Ex: Back-end Developer — March Process"
            maxLength={255}
            required
          />
        </label>
        <div className="form-teste-linha">
          <label>
            Stack
            <input
              type="text"
              value={stack}
              onChange={e => setStack(e.target.value)}
              placeholder="Ex: Java, Spring Boot"
              maxLength={255}
              required
            />
          </label>
          <label>
            Level
            <select value={nivel} onChange={e => setNivel(e.target.value)}>
              <option value="junior">Junior</option>
              <option value="pleno">Mid-level</option>
              <option value="senior">Senior</option>
            </select>
          </label>
        </div>
        <label>
          Number of questions ({totalPerguntas})
          <input
            type="range"
            min={5}
            max={15}
            value={totalPerguntas}
            onChange={e => setTotalPerguntas(Math.max(minimoPerguntas, Number(e.target.value)))}
          />
        </label>
        <label>
          Vacancy description (optional)
          <span className="curriculo-hint">Guide the questions the AI asks.</span>
          <textarea
            value={descricaoVaga}
            onChange={e => setDescricaoVaga(e.target.value)}
            placeholder="Here are the requirements of the vacancy..."
            rows={5}
            maxLength={20000}
          />
        </label>

        <fieldset className="perguntas-fixas">
          <legend>Fixed questions (optional)</legend>
          <p className="curriculo-hint">
            Every candidate answers these first, in this order {totalPerguntas}, generated by AI.
          </p>
          {perguntasFixas.map((pergunta, indice) => (
            <div key={indice} className="pergunta-fixa">
              <span className="pergunta-fixa-numero" aria-hidden="true">{indice + 1}</span>
              <textarea
                ref={el => { camposPergunta.current[indice] = el; }}
                aria-label={`Fixed question ${indice + 1}`}
                value={pergunta}
                onChange={e => alterarPergunta(indice, e.target.value)}
                rows={2}
                maxLength={2000}
              />
              <button type="button" className="botao-secundario" onClick={() => removerPergunta(indice)}>
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="botao-secundario"
            onClick={adicionarPergunta}
            disabled={perguntasFixas.length >= totalPerguntas}
          >
            + Add question
          </button>
        </fieldset>

        <div className="form-teste-acoes">
          <button type="submit" disabled={salvando}>
            {salvando ? 'Saving...' : editando ? 'Save changes' : 'Create assessment'}
          </button>
          <Link to={id ? `/empresa/testes/${id}` : '/empresa/testes'} onClick={() => apagarRascunho(chaveRascunho)}>
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
