/**
 * Modelos de regras.
 *
 * O Paranormal Sheets NÃO embute mecânicas inventadas. Atributos, perícias,
 * graduações, perfis, vocações e limites vêm de um "modelo de regras" que deve
 * ser preenchido com os dados do material ALPHA de Ordem Paranormal 2ª Edição.
 *
 * O modelo padrão abaixo começa vazio de propósito (status "a confirmar").
 * Preencha-o pela tela "Modelos de regras" (salvo na sua conta e reutilizável
 * nas suas mesas) ou edite o arquivo `src/regras/op2-alpha.json` para publicar
 * o modelo para todos os usuários do site.
 */

export interface DefAtributo {
  id: string;
  nome: string;
  sigla: string;
  descricao?: string;
}

export interface DefPericia {
  id: string;
  nome: string;
  atributoId: string;
  descricao?: string;
}

export interface DefGrau {
  id: string;
  nome: string;
  /** Valor numérico associado à graduação, quando o material definir um. */
  valor: number | null;
}

export interface ModeloRegras {
  id: string;
  nome: string;
  /** Referência ao material de origem (livro, página, versão do Alpha). */
  fonte: string;
  /** Marcado pelo usuário depois de conferir os dados com o material oficial. */
  confirmado: boolean;
  atributos: DefAtributo[];
  atributoMin: number | null;
  atributoMax: number | null;
  pericias: DefPericia[];
  /** Graduações de perícia, na ordem do material. Vazio = sem graduação. */
  graus: DefGrau[];
  /** Exibe um campo numérico livre em cada perícia (bônus/valor). */
  periciaComValor: boolean;
  perfis: string[];
  vocacoes: string[];
  categoriasHabilidade: string[];
  nivelMin: number | null;
  nivelMax: number | null;
  /** Rótulo do nível (ex.: "Nível"). Configurável para seguir o material. */
  rotuloNivel: string;
  /** Rótulo do campo de perfil/classe. */
  rotuloPerfil: string;
  observacoes: string;
}

export function modeloVazio(nome = 'Novo modelo'): ModeloRegras {
  return {
    id: '',
    nome,
    fonte: '',
    confirmado: false,
    atributos: [],
    atributoMin: null,
    atributoMax: null,
    pericias: [],
    graus: [],
    periciaComValor: false,
    perfis: [],
    vocacoes: [],
    categoriasHabilidade: [],
    nivelMin: null,
    nivelMax: null,
    rotuloNivel: 'Nível',
    rotuloPerfil: 'Perfil / classe',
    observacoes: '',
  };
}

/** Normaliza um objeto vindo do JSON/Firestore para um ModeloRegras completo. */
export function normalizarModelo(bruto: unknown, idPadrao = ''): ModeloRegras {
  const base = modeloVazio();
  const o = (bruto && typeof bruto === 'object' ? bruto : {}) as Record<string, unknown>;
  const lista = <T,>(v: unknown, f: (x: Record<string, unknown>) => T | null): T[] =>
    Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? f(x as Record<string, unknown>) : null)).filter((x): x is T => x !== null) : [];
  const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : []);
  return {
    ...base,
    id: str(o.id, idPadrao) || idPadrao,
    nome: str(o.nome, base.nome),
    fonte: str(o.fonte),
    confirmado: o.confirmado === true,
    atributos: lista(o.atributos, (a) =>
      str(a.nome) ? { id: str(a.id) || slug(str(a.nome)), nome: str(a.nome), sigla: str(a.sigla) || str(a.nome).slice(0, 3).toUpperCase(), descricao: str(a.descricao) } : null,
    ),
    atributoMin: num(o.atributoMin),
    atributoMax: num(o.atributoMax),
    pericias: lista(o.pericias, (p) =>
      str(p.nome) ? { id: str(p.id) || slug(str(p.nome)), nome: str(p.nome), atributoId: str(p.atributoId), descricao: str(p.descricao) } : null,
    ),
    graus: lista(o.graus, (g) => (str(g.nome) ? { id: str(g.id) || slug(str(g.nome)), nome: str(g.nome), valor: num(g.valor) } : null)),
    periciaComValor: o.periciaComValor === true,
    perfis: strs(o.perfis),
    vocacoes: strs(o.vocacoes),
    categoriasHabilidade: strs(o.categoriasHabilidade),
    nivelMin: num(o.nivelMin),
    nivelMax: num(o.nivelMax),
    rotuloNivel: str(o.rotuloNivel) || base.rotuloNivel,
    rotuloPerfil: str(o.rotuloPerfil) || base.rotuloPerfil,
    observacoes: str(o.observacoes),
  };
}

export function slug(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item'
  );
}

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** O modelo tem dados suficientes para montar atributos e perícias? */
export function modeloPreenchido(m: ModeloRegras): boolean {
  return m.atributos.length > 0 || m.pericias.length > 0;
}
