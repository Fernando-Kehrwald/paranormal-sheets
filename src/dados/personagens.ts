import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  deleteField,
  FieldPath,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ModeloRegras } from '../regras/modelo';
import { ehDado, type Dado } from '../regras/dados';
import { converterFicha } from '../regras/conversao';
import type {
  Ator,
  AtributoFicha,
  PericiaFicha,
  Personagem,
  RecursoId,
  RegistroHistorico,
  RegrasFicha,
} from '../tipos';

export const LIMITE_RECURSO = 9999;

export function regrasDoModelo(m: ModeloRegras): RegrasFicha {
  return {
    modeloNome: m.nome,
    perfis: m.perfis,
    vocacoes: m.vocacoes,
    categoriasHabilidade: m.categoriasHabilidade,
    nivelMin: m.nivelMin,
    nivelMax: m.nivelMax,
    rotuloNivel: m.rotuloNivel,
    rotuloPerfil: m.rotuloPerfil,
  };
}

export function atributosDoModelo(m: ModeloRegras): AtributoFicha[] {
  return m.atributos.map((a) => ({ id: a.id, nome: a.nome, sigla: a.sigla }));
}

export function periciasDoModelo(m: ModeloRegras): PericiaFicha[] {
  return m.pericias.map((p) => ({ id: p.id, nome: p.nome, atributoId: p.atributoId }));
}

/**
 * Dados iniciais: perícias começam em d4 (Destreinado, base da escala);
 * atributos começam sem dado, para o jogador escolher conforme a criação.
 */
export function dadosIniciaisPericias(pericias: PericiaFicha[]): Record<string, Dado> {
  return Object.fromEntries(pericias.map((p) => [p.id, 'd4' as Dado]));
}

/**
 * Acrescenta à ficha os atributos/perícias do modelo que ainda não existem,
 * sem alterar dados já escolhidos.
 */
export function mesclarModelo(p: Personagem, m: ModeloRegras): Pick<Personagem, 'atributos' | 'pericias' | 'regras'> & { novasPericias: PericiaFicha[] } {
  const atributos = [...p.atributos];
  for (const a of atributosDoModelo(m)) if (!atributos.some((x) => x.id === a.id)) atributos.push(a);
  const pericias = [...p.pericias];
  const novasPericias: PericiaFicha[] = [];
  for (const s of periciasDoModelo(m))
    if (!pericias.some((x) => x.id === s.id)) {
      pericias.push(s);
      novasPericias.push(s);
    }
  return { atributos, pericias, regras: regrasDoModelo(m), novasPericias };
}

const numero = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export function paraPersonagem(id: string, d: DocumentData): Personagem {
  const regras = (d.regras ?? {}) as Partial<RegrasFicha>;
  const conv = converterFicha(d);
  return {
    id,
    donoId: texto(d.donoId),
    donoNome: texto(d.donoNome),
    nome: texto(d.nome),
    apelido: texto(d.apelido),
    perfil: texto(d.perfil),
    vocacao: texto(d.vocacao),
    nivel: numero(d.nivel, 0),
    historia: texto(d.historia),
    observacoes: texto(d.observacoes),
    inventario: texto(d.inventario),
    estilo: d.estilo === 'dossie' || d.estilo === 'ritual' ? d.estilo : 'arquivo',
    atributos: conv.atributos,
    pericias: conv.pericias,
    dadosAtributos: conv.dadosAtributos,
    dadosPericias: conv.dadosPericias,
    precisaMigrar: conv.precisaMigrar,
    habilidades: lista(d.habilidades),
    equipamentos: lista(d.equipamentos),
    regras: {
      modeloNome: texto(regras.modeloNome),
      perfis: lista(regras.perfis),
      vocacoes: lista(regras.vocacoes),
      categoriasHabilidade: lista(regras.categoriasHabilidade),
      nivelMin: regras.nivelMin ?? null,
      nivelMax: regras.nivelMax ?? null,
      rotuloNivel: texto(regras.rotuloNivel) || 'Nível',
      rotuloPerfil: texto(regras.rotuloPerfil) || 'Perfil / classe',
    },
    pv: { atual: numero(d.pv?.atual), max: numero(d.pv?.max) },
    pd: { atual: numero(d.pd?.atual), max: numero(d.pd?.max) },
    mesaId: typeof d.mesaId === 'string' ? d.mesaId : null,
    retratoVersao: numero(d.retratoVersao),
    ultimoRegistro: texto(d.ultimoRegistro),
    criadoEm: d.criadoEm,
    atualizadoEm: d.atualizadoEm,
  };
}

export interface NovaFicha {
  nome: string;
  modelo: ModeloRegras;
  pvMax: number;
  pdMax: number;
}

export async function criarPersonagem(db: Firestore, dono: Ator, dados: NovaFicha): Promise<string> {
  const ref = doc(collection(db, 'personagens'));
  const pv = Math.max(0, Math.min(LIMITE_RECURSO, Math.trunc(dados.pvMax)));
  const pd = Math.max(0, Math.min(LIMITE_RECURSO, Math.trunc(dados.pdMax)));
  const batch = writeBatch(db);
  batch.set(ref, {
    donoId: dono.uid,
    donoNome: dono.nome,
    nome: dados.nome.trim().slice(0, 120) || 'Sem nome',
    apelido: '',
    perfil: '',
    vocacao: '',
    nivel: dados.modelo.nivelMin ?? 0,
    historia: '',
    observacoes: '',
    inventario: '',
    estilo: 'arquivo',
    atributos: atributosDoModelo(dados.modelo),
    pericias: periciasDoModelo(dados.modelo),
    dadosAtributos: {},
    dadosPericias: dadosIniciaisPericias(periciasDoModelo(dados.modelo)),
    habilidades: [],
    equipamentos: [],
    regras: regrasDoModelo(dados.modelo),
    pv: { atual: pv, max: pv },
    pd: { atual: pd, max: pd },
    mesaId: null,
    retratoVersao: 0,
    ultimoRegistro: '',
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  });
  await batch.commit();
  return ref.id;
}

/** Campos editáveis livremente (PV/PD atuais têm fluxo próprio, com histórico). */
export type CamposEditaveis = Partial<
  Pick<
    Personagem,
    | 'nome'
    | 'apelido'
    | 'perfil'
    | 'vocacao'
    | 'nivel'
    | 'historia'
    | 'observacoes'
    | 'inventario'
    | 'estilo'
    | 'atributos'
    | 'pericias'
    | 'habilidades'
    | 'equipamentos'
    | 'regras'
    | 'retratoVersao'
  >
>;

export async function salvarCampos(db: Firestore, pid: string, campos: CamposEditaveis): Promise<void> {
  await updateDoc(doc(db, 'personagens', pid), { ...campos, atualizadoEm: serverTimestamp() });
}

/**
 * Grava o dado de UM atributo ou perícia (caminho de campo individual), para
 * que mestre e jogador possam alterar dados diferentes ao mesmo tempo sem
 * sobrescrever um ao outro. `null` remove a escolha.
 */
export async function definirDado(
  db: Firestore,
  pid: string,
  tipo: 'atributo' | 'pericia',
  id: string,
  dado: Dado | null,
): Promise<void> {
  if (dado !== null && !ehDado(dado)) throw new Error('Dado inválido.');
  await updateDoc(
    doc(db, 'personagens', pid),
    new FieldPath(tipo === 'atributo' ? 'dadosAtributos' : 'dadosPericias', id),
    dado ?? deleteField(),
    'atualizadoEm',
    serverTimestamp(),
  );
}

/** Define vários dados de uma vez (ex.: perícias novas vindas de um modelo). */
export async function definirDados(db: Firestore, pid: string, tipo: 'atributo' | 'pericia', dados: Record<string, Dado>): Promise<void> {
  const entradas = Object.entries(dados);
  if (!entradas.length) return;
  const campo = tipo === 'atributo' ? 'dadosAtributos' : 'dadosPericias';
  const args: unknown[] = [];
  for (const [id, d] of entradas.slice(1)) args.push(new FieldPath(campo, id), d);
  await updateDoc(doc(db, 'personagens', pid), new FieldPath(campo, entradas[0][0]), entradas[0][1], ...args, 'atualizadoEm', serverTimestamp());
}

/**
 * Regrava uma ficha antiga no formato de dados: atributos/perícias sem os
 * campos numéricos antigos, dados convertidos nos mapas e campos sem
 * correspondência preservados em `valorAnterior` com `revisar: true`.
 */
export async function migrarFicha(db: Firestore, p: Personagem): Promise<void> {
  const limpar = <T extends { valorAnterior?: string; revisar?: boolean }>(x: T) => {
    const r: Record<string, unknown> = { ...x };
    if (!r.valorAnterior) delete r.valorAnterior;
    if (!r.revisar) delete r.revisar;
    return r;
  };
  await updateDoc(doc(db, 'personagens', p.id), {
    atributos: p.atributos.map(limpar),
    pericias: p.pericias.map(limpar),
    dadosAtributos: p.dadosAtributos,
    dadosPericias: p.dadosPericias,
    regras: p.regras,
    atualizadoEm: serverTimestamp(),
  });
}

export type OperacaoRecurso = { tipo: 'delta'; valor: number } | { tipo: 'definir'; valor: number };

export interface ResultadoRecurso {
  anterior: number;
  novo: number;
  max: number;
  registroId: string | null;
}

/**
 * Altera PV ou PD e grava o registro de histórico na MESMA transação.
 * A transação lê o valor atual no servidor e aplica o ajuste sobre ele; se
 * mestre e jogador alterarem ao mesmo tempo, o Firestore repete a transação
 * perdedora com o valor novo, preservando os dois ajustes.
 */
export async function ajustarRecurso(
  db: Firestore,
  ator: Ator,
  pid: string,
  recurso: RecursoId,
  op: OperacaoRecurso,
): Promise<ResultadoRecurso> {
  const ref = doc(db, 'personagens', pid);
  return comRepeticao(ref, async (marcar) =>
    runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Ficha não encontrada.');
      const d = snap.data();
      marcar(texto(d.ultimoRegistro));
      const atual = numero(d[recurso]?.atual);
      const max = numero(d[recurso]?.max);
      const alvo = op.tipo === 'delta' ? atual + Math.trunc(op.valor) : Math.trunc(op.valor);
      const novo = Math.max(0, Math.min(max, alvo));
      if (novo === atual) return { anterior: atual, novo, max, registroId: null };
      const reg = doc(collection(db, 'personagens', pid, 'historico'));
      tx.update(ref, {
        [`${recurso}.atual`]: novo,
        ultimoRegistro: reg.id,
        atualizadoEm: serverTimestamp(),
      });
      tx.set(reg, registro(ator, d, recurso, atual, novo, max));
      return { anterior: atual, novo, max, registroId: reg.id };
    }),
  );
}

function registro(ator: Ator, d: DocumentData, recurso: RecursoId, anterior: number, novo: number, max: number) {
  return {
    recurso,
    anterior,
    novo,
    delta: novo - anterior,
    max,
    autorId: ator.uid,
    autorNome: ator.nome.slice(0, 80),
    papel: d.donoId === ator.uid ? 'jogador' : 'mestre',
    mesaId: typeof d.mesaId === 'string' ? d.mesaId : null,
    personagemNome: texto(d.nome).slice(0, 120),
    criadoEm: serverTimestamp(),
  };
}

/**
 * Repete a transação quando outra pessoa alterou o mesmo recurso entre a
 * leitura e a gravação. Dependendo do momento, o servidor responde com
 * "aborted" ou recusa a gravação porque o estado mudou; em ambos os casos
 * conferimos se houve um registro novo antes de tentar de novo. Recusas reais
 * de permissão (sem mudança concorrente) são repassadas na hora.
 */
async function comRepeticao<T>(ref: DocumentReference, executar: (marcar: (ultimo: string) => void) => Promise<T>): Promise<T> {
  for (let tentativa = 0; ; tentativa++) {
    let visto: string | null = null;
    try {
      return await executar((u) => {
        visto = u;
      });
    } catch (e) {
      const codigo = (e as { code?: string })?.code ?? '';
      if (tentativa >= 8 || visto === null || !['permission-denied', 'aborted', 'failed-precondition'].includes(codigo)) throw e;
      const atual = await getDocFromServer(ref).catch(() => null);
      if (!atual?.exists() || texto(atual.data().ultimoRegistro) === visto) throw e;
      await new Promise((r) => setTimeout(r, 30 + Math.random() * 120 * (tentativa + 1)));
    }
  }
}

/**
 * Altera o máximo de PV/PD (somente por ação explícita do usuário). Se o atual
 * ficar acima do novo máximo, ele é reduzido e a mudança entra no histórico.
 */
export async function definirMaximo(db: Firestore, ator: Ator, pid: string, recurso: RecursoId, maximo: number) {
  const ref = doc(db, 'personagens', pid);
  const max = Math.max(0, Math.min(LIMITE_RECURSO, Math.trunc(maximo)));
  await comRepeticao(ref, async (marcar) =>
    runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Ficha não encontrada.');
      const d = snap.data();
      marcar(texto(d.ultimoRegistro));
      const atual = numero(d[recurso]?.atual);
      if (atual <= max) {
        tx.update(ref, { [`${recurso}.max`]: max, atualizadoEm: serverTimestamp() });
        return;
      }
      const reg = doc(collection(db, 'personagens', pid, 'historico'));
      tx.update(ref, { [recurso]: { atual: max, max }, ultimoRegistro: reg.id, atualizadoEm: serverTimestamp() });
      tx.set(reg, registro(ator, d, recurso, atual, max, max));
    }),
  );
}

/** Exclui a ficha (somente o titular). Desfaz o vínculo com a mesa, se houver. */
export async function excluirPersonagem(db: Firestore, dono: Ator, pid: string): Promise<void> {
  const ref = doc(db, 'personagens', pid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const mesaId = snap.data().mesaId;
  const batch = writeBatch(db);
  if (typeof mesaId === 'string') {
    const membroRef = doc(db, 'mesas', mesaId, 'membros', dono.uid);
    const membro = await getDoc(membroRef).catch(() => null);
    if (membro?.exists() && membro.data().personagemId === pid) {
      batch.update(membroRef, { personagemId: null });
    }
  }
  batch.delete(doc(db, 'personagens', pid, 'imagens', 'retrato'));
  batch.delete(ref);
  await batch.commit();
}

export function ouvirPersonagem(
  db: Firestore,
  pid: string,
  aoMudar: (p: Personagem | null, pendente: boolean) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'personagens', pid),
    { includeMetadataChanges: true },
    (s) => aoMudar(s.exists() ? paraPersonagem(s.id, s.data()) : null, s.metadata.hasPendingWrites),
    aoErrar,
  );
}

export function ouvirMeusPersonagens(
  db: Firestore,
  uid: string,
  aoMudar: (lista: Personagem[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'personagens'), where('donoId', '==', uid)),
    (s) => {
      const lista = s.docs.map((d) => paraPersonagem(d.id, d.data()));
      lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      aoMudar(lista);
    },
    aoErrar,
  );
}

export function ouvirHistorico(
  db: Firestore,
  pid: string,
  maximo: number,
  aoMudar: (lista: RegistroHistorico[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'personagens', pid, 'historico'), orderBy('criadoEm', 'desc'), limit(maximo)),
    (s) =>
      aoMudar(
        s.docs.map((d) => ({ id: d.id, personagemId: pid, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<RegistroHistorico, 'id' | 'personagemId'>) })),
      ),
    aoErrar,
  );
}

export async function apagarRetratoDoc(db: Firestore, pid: string) {
  await deleteDoc(doc(db, 'personagens', pid, 'imagens', 'retrato'));
}
