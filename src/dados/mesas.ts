import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { normalizarModelo, type ModeloRegras } from '../regras/modelo';
import type { Ator, Convite, Membro, Mesa } from '../tipos';
import { ErroAmigavel, codigoErro } from './erros';

// Sem caracteres ambíguos (0/O, 1/I/L) para facilitar o ditado na mesa.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const TAMANHO_CODIGO = 8;

export function gerarCodigo(): string {
  const bytes = new Uint8Array(TAMANHO_CODIGO);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

export function normalizarCodigo(c: string): string {
  return c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
}

export function paraMesa(id: string, d: DocumentData): Mesa {
  return {
    id,
    nome: typeof d.nome === 'string' ? d.nome : '',
    descricao: typeof d.descricao === 'string' ? d.descricao : '',
    mestreId: d.mestreId,
    mestreNome: typeof d.mestreNome === 'string' ? d.mestreNome : '',
    maxJogadores: typeof d.maxJogadores === 'number' ? d.maxJogadores : 0,
    totalJogadores: typeof d.totalJogadores === 'number' ? d.totalJogadores : 0,
    codigo: typeof d.codigo === 'string' ? d.codigo : '',
    capaVersao: typeof d.capaVersao === 'number' ? d.capaVersao : 0,
    modelo: d.modelo ? normalizarModelo(d.modelo) : null,
    criadoEm: d.criadoEm,
  };
}

export interface NovaMesa {
  nome: string;
  descricao: string;
  mestreNome: string;
  maxJogadores: number;
  modelo: ModeloRegras | null;
}

/** Cria a mesa e o convite em um único lote. Repete se o código já existir. */
export async function criarMesa(db: Firestore, mestre: Ator, dados: NovaMesa): Promise<{ id: string; codigo: string }> {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const mesaRef = doc(collection(db, 'mesas'));
    const codigo = gerarCodigo();
    const batch = writeBatch(db);
    const nome = dados.nome.trim().slice(0, 120) || 'Mesa sem nome';
    const mestreNome = (dados.mestreNome.trim() || mestre.nome).slice(0, 80);
    batch.set(mesaRef, {
      nome,
      descricao: dados.descricao.slice(0, 5000),
      mestreId: mestre.uid,
      mestreNome,
      maxJogadores: Math.max(1, Math.min(50, Math.trunc(dados.maxJogadores))),
      totalJogadores: 0,
      codigo,
      capaVersao: 0,
      modelo: dados.modelo,
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    });
    batch.set(doc(db, 'convites', codigo), {
      mesaId: mesaRef.id,
      mestreId: mestre.uid,
      nomeMesa: nome,
      mestreNome,
      criadoEm: serverTimestamp(),
    });
    try {
      await batch.commit();
      return { id: mesaRef.id, codigo };
    } catch (e) {
      // Código já usado por outra mesa: a gravação vira "update" e é negada.
      if (codigoErro(e) !== 'permission-denied' || tentativa === 4) throw e;
    }
  }
  throw new ErroAmigavel('Não foi possível gerar um código de convite. Tente novamente.');
}

export interface AlteracoesMesa {
  nome?: string;
  descricao?: string;
  mestreNome?: string;
  maxJogadores?: number;
  modelo?: ModeloRegras | null;
  capaVersao?: number;
}

export async function atualizarMesa(db: Firestore, mesa: Mesa, alt: AlteracoesMesa): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'mesas', mesa.id), { ...alt, atualizadoEm: serverTimestamp() });
  if (alt.nome !== undefined || alt.mestreNome !== undefined) {
    batch.update(doc(db, 'convites', mesa.codigo), {
      nomeMesa: (alt.nome ?? mesa.nome).slice(0, 120),
      mestreNome: (alt.mestreNome ?? mesa.mestreNome).slice(0, 80),
    });
  }
  await batch.commit();
}

/** Gera um novo código: o anterior deixa de funcionar imediatamente. */
export async function novoCodigo(db: Firestore, mestre: Ator, mesa: Mesa): Promise<string> {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const codigo = gerarCodigo();
    const batch = writeBatch(db);
    batch.update(doc(db, 'mesas', mesa.id), { codigo, atualizadoEm: serverTimestamp() });
    batch.set(doc(db, 'convites', codigo), {
      mesaId: mesa.id,
      mestreId: mestre.uid,
      nomeMesa: mesa.nome,
      mestreNome: mesa.mestreNome,
      criadoEm: serverTimestamp(),
    });
    if (mesa.codigo) batch.delete(doc(db, 'convites', mesa.codigo));
    try {
      await batch.commit();
      return codigo;
    } catch (e) {
      if (codigoErro(e) !== 'permission-denied' || tentativa === 4) throw e;
    }
  }
  throw new ErroAmigavel('Não foi possível gerar um novo código.');
}

export async function buscarConvite(db: Firestore, codigoBruto: string): Promise<(Convite & { codigo: string }) | null> {
  const codigo = normalizarCodigo(codigoBruto);
  if (codigo.length < 4) return null;
  const s = await getDoc(doc(db, 'convites', codigo));
  if (!s.exists()) return null;
  const d = s.data();
  return { codigo, mesaId: d.mesaId, mestreId: d.mestreId, nomeMesa: d.nomeMesa ?? '', mestreNome: d.mestreNome ?? '' };
}

/**
 * Entra na mesa pelo código. O vínculo e a reserva da vaga (incremento
 * atômico) vão no mesmo lote; as regras comparam com o total no servidor,
 * então duas entradas simultâneas nunca ultrapassam o limite.
 */
export async function entrarNaMesa(db: Firestore, jogador: Ator, codigoBruto: string): Promise<string> {
  const convite = await buscarConvite(db, codigoBruto);
  if (!convite) throw new ErroAmigavel('Código de convite não encontrado. Confira com o mestre.');
  if (convite.mestreId === jogador.uid) throw new ErroAmigavel('Você é o mestre desta mesa.');
  const membroRef = doc(db, 'mesas', convite.mesaId, 'membros', jogador.uid);
  const existente = await getDoc(membroRef).catch(() => null);
  if (existente?.exists()) return convite.mesaId;
  const batch = writeBatch(db);
  batch.set(membroRef, {
    uid: jogador.uid,
    nome: jogador.nome.slice(0, 80),
    personagemId: null,
    codigo: convite.codigo,
    entrouEm: serverTimestamp(),
  });
  batch.update(doc(db, 'mesas', convite.mesaId), { totalJogadores: increment(1) });
  try {
    await batch.commit();
  } catch (e) {
    if (codigoErro(e) === 'permission-denied') {
      throw new ErroAmigavel('Não foi possível entrar: a mesa está com todas as vagas ocupadas ou o código foi substituído.');
    }
    throw e;
  }
  return convite.mesaId;
}

/**
 * Vincula (ou desvincula, com pid = null) uma ficha do jogador à mesa.
 * Desfaz vínculos anteriores da ficha e da vaga no mesmo lote.
 */
export async function vincularPersonagem(db: Firestore, jogador: Ator, mesaId: string, pid: string | null): Promise<void> {
  const membroRef = doc(db, 'mesas', mesaId, 'membros', jogador.uid);
  const membro = await getDoc(membroRef);
  if (!membro.exists()) throw new ErroAmigavel('Você não participa desta mesa.');
  const anterior = membro.data().personagemId as string | null;
  if (anterior === pid) return;
  const batch = writeBatch(db);
  if (anterior) {
    batch.update(doc(db, 'personagens', anterior), { mesaId: null, atualizadoEm: serverTimestamp() });
  }
  if (pid) {
    const fichaRef = doc(db, 'personagens', pid);
    const ficha = await getDoc(fichaRef);
    if (!ficha.exists() || ficha.data().donoId !== jogador.uid) throw new ErroAmigavel('Ficha não encontrada.');
    const outraMesa = ficha.data().mesaId;
    if (typeof outraMesa === 'string' && outraMesa !== mesaId) {
      const outroMembroRef = doc(db, 'mesas', outraMesa, 'membros', jogador.uid);
      const outro = await getDoc(outroMembroRef).catch(() => null);
      if (outro?.exists() && outro.data().personagemId === pid) batch.update(outroMembroRef, { personagemId: null });
    }
    batch.update(fichaRef, { mesaId, atualizadoEm: serverTimestamp() });
  }
  batch.update(membroRef, { personagemId: pid });
  await batch.commit();
}

/** O jogador deixa a mesa; a ficha continua com o titular. */
export async function sairDaMesa(db: Firestore, jogador: Ator, mesaId: string): Promise<void> {
  const membroRef = doc(db, 'mesas', mesaId, 'membros', jogador.uid);
  const membro = await getDoc(membroRef);
  if (!membro.exists()) return;
  const pid = membro.data().personagemId as string | null;
  const batch = writeBatch(db);
  batch.delete(membroRef);
  batch.update(doc(db, 'mesas', mesaId), { totalJogadores: increment(-1) });
  if (pid) batch.update(doc(db, 'personagens', pid), { mesaId: null, atualizadoEm: serverTimestamp() });
  await batch.commit();
}

/**
 * O mestre remove um jogador: apaga o vínculo (o acesso compartilhado termina
 * na hora), libera a vaga e desvincula a ficha, que continua com o titular.
 */
export async function removerJogador(db: Firestore, mesaId: string, membro: Membro): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'mesas', mesaId, 'membros', membro.uid));
  batch.update(doc(db, 'mesas', mesaId), { totalJogadores: increment(-1) });
  if (membro.personagemId) {
    batch.update(doc(db, 'personagens', membro.personagemId), { mesaId: null, atualizadoEm: serverTimestamp() });
  }
  await batch.commit();
}

export async function excluirMesa(db: Firestore, mesa: Mesa): Promise<void> {
  const membros = await getDocs(collection(db, 'mesas', mesa.id, 'membros'));
  for (const m of membros.docs) {
    await removerJogador(db, mesa.id, m.data() as Membro);
  }
  const batch = writeBatch(db);
  if (mesa.codigo) batch.delete(doc(db, 'convites', mesa.codigo));
  batch.delete(doc(db, 'mesas', mesa.id, 'imagens', 'capa'));
  batch.delete(doc(db, 'mesas', mesa.id));
  await batch.commit();
}

export function ouvirMesa(
  db: Firestore,
  mesaId: string,
  aoMudar: (m: Mesa | null) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(doc(db, 'mesas', mesaId), (s) => aoMudar(s.exists() ? paraMesa(s.id, s.data()) : null), aoErrar);
}

export function ouvirMembros(
  db: Firestore,
  mesaId: string,
  aoMudar: (m: Membro[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'mesas', mesaId, 'membros'),
    (s) => {
      const lista = s.docs.map((d) => d.data() as Membro);
      lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      aoMudar(lista);
    },
    aoErrar,
  );
}

export function ouvirMesasComoMestre(
  db: Firestore,
  uid: string,
  aoMudar: (m: Mesa[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'mesas'), where('mestreId', '==', uid)),
    (s) => aoMudar(s.docs.map((d) => paraMesa(d.id, d.data()))),
    aoErrar,
  );
}

/** Ids das mesas em que o usuário participa como jogador. */
export function ouvirParticipacoes(
  db: Firestore,
  uid: string,
  aoMudar: (mesaIds: { mesaId: string; personagemId: string | null }[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collectionGroup(db, 'membros'), where('uid', '==', uid)),
    (s) =>
      aoMudar(
        s.docs
          .map((d) => ({ mesaId: d.ref.parent.parent?.id ?? '', personagemId: (d.data().personagemId as string | null) ?? null }))
          .filter((x) => x.mesaId),
      ),
    aoErrar,
  );
}
