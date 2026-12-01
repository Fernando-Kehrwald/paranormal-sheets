import type { Timestamp } from 'firebase/firestore';
import type { ModeloRegras } from './regras/modelo';
import type { Dado } from './regras/dados';
export type { Dado } from './regras/dados';

export type RecursoId = 'pv' | 'pd';

export interface Recurso {
  atual: number;
  max: number;
}

/**
 * Estrutura do atributo. O dado escolhido fica em Personagem.dadosAtributos
 * (mapa validado nas regras do Firestore: só d4, d6, d8, d10 e d12).
 */
export interface AtributoFicha {
  id: string;
  nome: string;
  sigla: string;
  /** Valor da ficha antiga sem correspondência na escala (preservado). */
  valorAnterior?: string;
  /** Campo sinalizado para revisão manual após a conversão. */
  revisar?: boolean;
}

/** Estrutura da perícia. O dado fica em Personagem.dadosPericias. */
export interface PericiaFicha {
  id: string;
  nome: string;
  atributoId: string;
  valorAnterior?: string;
  revisar?: boolean;
}

export interface Habilidade {
  id: string;
  nome: string;
  descricao: string;
  categoria: string;
  observacoes: string;
}

export type CategoriaItem = 'arma' | 'protecao' | 'equipamento' | 'item';

export interface Item {
  id: string;
  categoria: CategoriaItem;
  nome: string;
  descricao: string;
  quantidade: number;
}

export type EstiloFicha = 'arquivo' | 'dossie' | 'ritual';

/** Parte do modelo de regras copiada para a ficha (configuração local). */
export interface RegrasFicha {
  modeloNome: string;
  perfis: string[];
  vocacoes: string[];
  categoriasHabilidade: string[];
  nivelMin: number | null;
  nivelMax: number | null;
  rotuloNivel: string;
  rotuloPerfil: string;
}

export interface Personagem {
  id: string;
  donoId: string;
  donoNome: string;
  nome: string;
  apelido: string;
  perfil: string;
  vocacao: string;
  nivel: number;
  historia: string;
  observacoes: string;
  inventario: string;
  estilo: EstiloFicha;
  atributos: AtributoFicha[];
  pericias: PericiaFicha[];
  /** id do atributo → dado. Ausente = dado ainda não escolhido. */
  dadosAtributos: Record<string, Dado>;
  /** id da perícia → dado. */
  dadosPericias: Record<string, Dado>;
  /** Calculado na leitura: a ficha tem campos no formato antigo. */
  precisaMigrar: boolean;
  habilidades: Habilidade[];
  equipamentos: Item[];
  regras: RegrasFicha;
  pv: Recurso;
  pd: Recurso;
  mesaId: string | null;
  retratoVersao: number;
  ultimoRegistro: string;
  criadoEm?: Timestamp;
  atualizadoEm?: Timestamp;
}

export interface Mesa {
  id: string;
  nome: string;
  descricao: string;
  mestreId: string;
  mestreNome: string;
  maxJogadores: number;
  totalJogadores: number;
  codigo: string;
  capaVersao: number;
  modelo: ModeloRegras | null;
  criadoEm?: Timestamp;
}

export interface Membro {
  uid: string;
  nome: string;
  personagemId: string | null;
  codigo: string;
  entrouEm?: Timestamp;
}

export interface Convite {
  mesaId: string;
  mestreId: string;
  nomeMesa: string;
  mestreNome: string;
}

export interface RegistroHistorico {
  id: string;
  personagemId: string;
  recurso: RecursoId;
  anterior: number;
  novo: number;
  delta: number;
  max: number;
  autorId: string;
  autorNome: string;
  papel: 'jogador' | 'mestre';
  mesaId: string | null;
  personagemNome: string;
  criadoEm?: Timestamp;
}

export interface Ator {
  uid: string;
  nome: string;
}

export const NOMES_RECURSO: Record<RecursoId, { sigla: string; nome: string }> = {
  pv: { sigla: 'PV', nome: 'Pontos de Vida' },
  pd: { sigla: 'PD', nome: 'Pontos de Determinação' },
};

export const CATEGORIAS_ITEM: { id: CategoriaItem; nome: string; plural: string }[] = [
  { id: 'arma', nome: 'Arma', plural: 'Armas' },
  { id: 'protecao', nome: 'Proteção', plural: 'Proteções' },
  { id: 'equipamento', nome: 'Equipamento', plural: 'Equipamentos' },
  { id: 'item', nome: 'Item', plural: 'Itens' },
];
