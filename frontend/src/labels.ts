import type {
  AssessmentInviteStatus, Dificuldade, EtapaStar, InterviewStatus, NivelDominio, NivelPercebido, PapelEmpresa,
  Recomendacao, StatusEtapaStar, TamanhoEmpresa, TipoConta, TipoEntrevista, VeredictoCurriculo,
} from './types/interview';

export const tamanhoEmpresaLabel: Record<TamanhoEmpresa, string> = {
  ATE_10: 'Up to 10 people',
  DE_11_A_50: '11 to 50 people',
  DE_51_A_200: '51 to 200 people',
  DE_201_A_1000: '201 to 1,000 people',
  MAIS_DE_1000: 'More than 1,000 people',
};

// Traduz os valores de enum que vêm crus da API (sempre em maiúsculas, ver
// types/interview.ts) para o rótulo exibido na tela — mantém os componentes
// livres de cadeias de if/switch repetidas.
export const dificuldadeLabel: Record<Dificuldade, string> = {
  BASICO: 'Basic',
  INTERMEDIARIO: 'Intermediate',
  AVANCADO: 'Advanced',
};

export const nivelDominioLabel: Record<NivelDominio, string> = {
  SEM_CONHECIMENTO: 'No knowledge',
  BASICO: 'Basic',
  INTERMEDIARIO: 'Intermediate',
  AVANCADO: 'Advanced',
};

export const nivelPercebidoLabel: Record<NivelPercebido, string> = {
  JUNIOR: 'Junior',
  PLENO: 'Mid-level',
  SENIOR: 'Senior',
};

export const recomendacaoLabel: Record<Recomendacao, string> = {
  APROVADO: 'Recommended',
  APROVADO_COM_RESSALVAS: 'Recommended with reservations',
  NAO_APROVADO: 'Not recommended',
};

export const veredictoCurriculoLabel: Record<VeredictoCurriculo, string> = {
  RUIM: 'Poor',
  REGULAR: 'Fair',
  BOM: 'Good',
  EXCELENTE: 'Excellent',
};

export const tipoContaLabel: Record<TipoConta, string> = {
  CANDIDATO: 'Candidate',
  RECRUTADOR: 'Recruiter',
};

export const papelEmpresaLabel: Record<PapelEmpresa, string> = {
  ADMIN: 'Administrator',
  RECRUTADOR: 'Recruiter',
};

// Nível do teste/treino: o formulário grava em minúsculas (junior/pleno/senior).
export const nivelLabel: Record<string, string> = {
  junior: 'Junior',
  pleno: 'Mid-level',
  senior: 'Senior',
};

export const conviteTesteStatusLabel: Record<AssessmentInviteStatus, string> = {
  PENDENTE: 'Awaiting candidate',
  ACEITO: 'Started',
  CANCELADO: 'Canceled',
  EXPIRADO: 'Expired',
};

// Andamento do candidato no teste, do ponto de vista da empresa.
export const andamentoTesteLabel: Record<InterviewStatus, string> = {
  EM_ANDAMENTO: 'In progress',
  FINALIZADA: 'Completed',
  ABANDONADA: 'Withdrew',
};

// Treino comportamental (v1.4): tipo e etapas do método STAR.
export const tipoEntrevistaLabel: Record<TipoEntrevista, string> = {
  TECNICA: 'Technical',
  COMPORTAMENTAL: 'Behavioral',
};

export const etapaStarLabel: Record<EtapaStar, string> = {
  SITUACAO: 'Situation',
  TAREFA: 'Tarefa',
  ACAO: 'Action',
  RESULTADO: 'Result',
};

export const statusEtapaStarLabel: Record<StatusEtapaStar, string> = {
  CLARA: 'Clear',
  FRACA: 'Weak',
  AUSENTE: 'Missing',
};
