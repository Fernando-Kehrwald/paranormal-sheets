/**
 * Escalas de dados de Ordem Paranormal 2ª Edição (Alpha), conforme o material
 * fornecido: atributos e perícias operam em uma escala de d4 a d12.
 * O site só REGISTRA o dado da ficha; as rolagens são feitas na mesa física.
 */

export const DADOS = ['d4', 'd6', 'd8', 'd10', 'd12'] as const;
export type Dado = (typeof DADOS)[number];

export interface DegrauEscala {
  dado: Dado;
  /** Classificação (atributos) ou graduação (perícias). */
  nome: string;
  descricao: string;
}

export const ESCALA_ATRIBUTOS: Record<Dado, DegrauEscala> = {
  d4: { dado: 'd4', nome: 'Abaixo da média', descricao: 'Uma criança, idoso ou enfermo.' },
  d6: { dado: 'd6', nome: 'Média humana', descricao: 'Um adulto típico.' },
  d8: { dado: 'd8', nome: 'Acima da média', descricao: 'Uma pessoa talentosa ou treinada.' },
  d10: { dado: 'd10', nome: 'Muito acima da média', descricao: 'Um dos melhores de sua região.' },
  d12: { dado: 'd12', nome: 'Ápice humano', descricao: 'Um dos melhores do mundo, como um atleta olímpico ou ganhador do Nobel.' },
};

export const ESCALA_PERICIAS: Record<Dado, DegrauEscala> = {
  d4: { dado: 'd4', nome: 'Destreinado', descricao: 'Leigo, inapto ou ignorante.' },
  d6: { dado: 'd6', nome: 'Treinado', descricao: 'Profissional iniciante.' },
  d8: { dado: 'd8', nome: 'Especialista', descricao: 'Profissional veterano.' },
  d10: { dado: 'd10', nome: 'Mestre', descricao: 'Pode dar palestras e ganhar prêmios em seu campo de atuação.' },
  d12: { dado: 'd12', nome: 'Grão-mestre', descricao: 'Renomado internacionalmente por seu conhecimento.' },
};

/** O treinamento começa no d6: d6, d8, d10 e d12 contam como perícia treinada. */
export const DADOS_TREINADOS: readonly Dado[] = ['d6', 'd8', 'd10', 'd12'];

export function ehDado(v: unknown): v is Dado {
  return typeof v === 'string' && (DADOS as readonly string[]).includes(v);
}

export function periciaTreinada(dado: Dado | null | undefined): boolean {
  return !!dado && DADOS_TREINADOS.includes(dado);
}

/** "d8 · Especialista" / "d8 · Acima da média". */
export function rotuloDado(dado: Dado, tipo: 'atributo' | 'pericia'): string {
  return `${dado} · ${(tipo === 'atributo' ? ESCALA_ATRIBUTOS : ESCALA_PERICIAS)[dado].nome}`;
}

/** Correspondência confirmada: os números da escala (4, 6, 8, 10, 12). */
export function dadoDoNumero(n: unknown): Dado | null {
  if (typeof n !== 'number' || !Number.isInteger(n)) return null;
  const d = `d${n}`;
  return ehDado(d) ? d : null;
}

const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Correspondência confirmada: nome exato de uma graduação da escala de perícias, ou "d8" etc. */
export function dadoDaGraduacao(nome: unknown): Dado | null {
  if (typeof nome !== 'string') return null;
  const n = normalizar(nome);
  if (ehDado(n)) return n;
  for (const d of DADOS) if (normalizar(ESCALA_PERICIAS[d].nome) === n) return d;
  return null;
}
