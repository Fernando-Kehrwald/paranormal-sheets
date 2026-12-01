/**
 * Conversão das fichas criadas antes da escala de dados.
 *
 * Antes, atributos tinham "valor" numérico e perícias tinham "grauId" (uma
 * graduação configurável) e/ou "valor". Agora o dado fica em
 * dadosAtributos / dadosPericias. Um valor antigo só é convertido quando há
 * correspondência confirmada com a escala:
 *   - número 4, 6, 8, 10 ou 12  → d4 … d12;
 *   - graduação chamada Destreinado, Treinado, Especialista, Mestre ou
 *     Grão-mestre (ou "d4"…"d12"), ou cujo valor seja 4…12 → dado correspondente
 *     (o número interno de uma graduação reconhecida pelo nome é bônus do modelo
 *     antigo e só pesa se apontar para OUTRO dado).
 * Se algum dado antigo não corresponder, ou se as fontes discordarem, o valor
 * anterior é preservado em `valorAnterior` e o campo é marcado para revisão.
 */
import { dadoDaGraduacao, dadoDoNumero, ehDado, type Dado } from './dados';

export interface AtributoConvertido {
  id: string;
  nome: string;
  sigla: string;
  valorAnterior?: string;
  revisar?: boolean;
}

export interface PericiaConvertida {
  id: string;
  nome: string;
  atributoId: string;
  valorAnterior?: string;
  revisar?: boolean;
}

export interface ResultadoConversao {
  atributos: AtributoConvertido[];
  pericias: PericiaConvertida[];
  dadosAtributos: Record<string, Dado>;
  dadosPericias: Record<string, Dado>;
  /** Há campos antigos que precisam ser regravados no novo formato. */
  precisaMigrar: boolean;
}

type Bruto = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const obj = (v: unknown): Bruto => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Bruto) : {});
const lista = (v: unknown): Bruto[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').map((x) => x as Bruto) : []);

function mapaDados(v: unknown): Record<string, Dado> {
  const r: Record<string, Dado> = {};
  for (const [k, d] of Object.entries(obj(v))) if (ehDado(d)) r[k] = d;
  return r;
}

function flags(a: Bruto): { valorAnterior?: string; revisar?: boolean } {
  const r: { valorAnterior?: string; revisar?: boolean } = {};
  if (typeof a.valorAnterior === 'string' && a.valorAnterior) r.valorAnterior = a.valorAnterior;
  if (a.revisar === true) r.revisar = true;
  return r;
}

export function converterFicha(d: Bruto): ResultadoConversao {
  const dadosAtributos = mapaDados(d.dadosAtributos);
  const dadosPericias = mapaDados(d.dadosPericias);
  const grausAntigos = lista(obj(d.regras).graus);
  let precisaMigrar = false;

  const atributos = lista(d.atributos).map((a): AtributoConvertido => {
    const id = texto(a.id);
    const base: AtributoConvertido = { id, nome: texto(a.nome), sigla: texto(a.sigla), ...flags(a) };
    if (!('valor' in a)) return base;
    // Campo antigo encontrado.
    precisaMigrar = true;
    if (dadosAtributos[id]) return base; // já havia dado no formato novo
    const convertido = dadoDoNumero(a.valor);
    if (convertido) {
      dadosAtributos[id] = convertido;
      return base;
    }
    if (a.valor === null || a.valor === undefined) return base;
    return { ...base, valorAnterior: `Valor ${String(a.valor)}`, revisar: true };
  });

  const pericias = lista(d.pericias).map((p): PericiaConvertida => {
    const id = texto(p.id);
    const base: PericiaConvertida = { id, nome: texto(p.nome), atributoId: texto(p.atributoId), ...flags(p) };
    if (!('grauId' in p) && !('valor' in p)) return base;
    precisaMigrar = true;
    if (dadosPericias[id]) return base;

    const candidatos = new Set<Dado>();
    const descricao: string[] = [];
    let semCorrespondencia = false;

    const grauId = texto(p.grauId);
    if (grauId) {
      const grau = grausAntigos.find((g) => texto(g.id) === grauId);
      if (!grau) {
        semCorrespondencia = true;
        descricao.push(`Graduação ${grauId}`);
      } else {
        const porNome = dadoDaGraduacao(grau.nome);
        const porValor = dadoDoNumero(grau.valor);
        descricao.push(`Graduação ${texto(grau.nome)}${typeof grau.valor === 'number' ? ` (${grau.valor})` : ''}`);
        if (porNome) candidatos.add(porNome);
        if (porValor) candidatos.add(porValor);
        if (!porNome && !porValor) semCorrespondencia = true;
      }
    }
    if (typeof p.valor === 'number') {
      const porValor = dadoDoNumero(p.valor);
      descricao.push(`Valor ${p.valor}`);
      if (porValor) candidatos.add(porValor);
      else semCorrespondencia = true;
    }

    if (!semCorrespondencia && candidatos.size === 1) {
      dadosPericias[id] = [...candidatos][0];
      return base;
    }
    if (descricao.length === 0) return base; // nada a preservar
    return { ...base, valorAnterior: descricao.join(' · '), revisar: true };
  });

  const regras = obj(d.regras);
  if ('atributoMin' in regras || 'atributoMax' in regras || 'graus' in regras || 'periciaComValor' in regras) precisaMigrar = true;

  return { atributos, pericias, dadosAtributos, dadosPericias, precisaMigrar };
}
