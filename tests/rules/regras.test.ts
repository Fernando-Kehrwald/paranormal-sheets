/**
 * Testes das Regras de Segurança contra o emulador do Firestore, usando a
 * MESMA camada de dados do site (src/dados). Execute com: npm run test:rules
 */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  collection,
  collectionGroup,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  increment,
  initializeFirestore,
  query,
  serverTimestamp,
  setDoc,
  terminate,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { criarMesa, entrarNaMesa, novoCodigo, paraMesa, removerJogador, sairDaMesa, vincularPersonagem } from '../../src/dados/mesas';
import { ajustarRecurso, criarPersonagem, definirDado, definirMaximo, excluirPersonagem, migrarFicha, paraPersonagem, salvarCampos } from '../../src/dados/personagens';
import { salvarImagem } from '../../src/dados/imagens';
import { modeloVazio, type ModeloRegras } from '../../src/regras/modelo';
import type { Ator, Membro } from '../../src/tipos';

const PROJETO = 'demo-paranormal';
let env: RulesTestEnvironment;
const apps: FirebaseApp[] = [];
const bancos: Firestore[] = [];

function banco(uid: string): Firestore {
  const app = initializeApp({ projectId: PROJETO, apiKey: 'demo' }, `${uid}-${Math.random()}`);
  const db = initializeFirestore(app, {});
  connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: { user_id: uid, sub: uid } });
  apps.push(app);
  bancos.push(db);
  return db;
}

const negado = async (p: Promise<unknown>) => {
  await expect(p).rejects.toMatchObject({ code: 'permission-denied' });
};

const mestre: Ator = { uid: 'mestre', nome: 'Mestra Helena' };
const jogadorA: Ator = { uid: 'ana', nome: 'Ana' };
const jogadorB: Ator = { uid: 'bruno', nome: 'Bruno' };
const estranho: Ator = { uid: 'intruso', nome: 'Intruso' };

let dbMestre: Firestore, dbA: Firestore, dbB: Firestore, dbX: Firestore;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJETO,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  dbMestre = banco(mestre.uid);
  dbA = banco(jogadorA.uid);
  dbB = banco(jogadorB.uid);
  dbX = banco(estranho.uid);
});

afterAll(async () => {
  await Promise.all(bancos.map((b) => terminate(b)));
  await Promise.all(apps.map((a) => deleteApp(a)));
  await env.cleanup();
});

async function cenarioBase(max = 4) {
  const { id: mesaId, codigo } = await criarMesa(dbMestre, mestre, {
    nome: 'Arquivo 7',
    descricao: 'Campanha de teste',
    mestreNome: '',
    maxJogadores: max,
    modelo: null,
  });
  await entrarNaMesa(dbA, jogadorA, codigo);
  const pid = await criarPersonagem(dbA, jogadorA, { nome: 'Ronan', modelo: modeloVazio(), pvMax: 30, pdMax: 15 });
  await vincularPersonagem(dbA, jogadorA, mesaId, pid);
  return { mesaId, codigo, pid };
}

describe('mesas e convites', () => {
  it('o criador vira mestre e o convite é criado junto', async () => {
    const { id: mesaId, codigo } = await criarMesa(dbMestre, mestre, {
      nome: 'Mesa',
      descricao: '',
      mestreNome: '',
      maxJogadores: 3,
      modelo: null,
    });
    const mesa = paraMesa(mesaId, (await getDoc(doc(dbMestre, 'mesas', mesaId))).data()!);
    expect(mesa.mestreId).toBe(mestre.uid);
    expect(mesa.codigo).toBe(codigo);
    expect((await getDoc(doc(dbX, 'convites', codigo))).data()?.mesaId).toBe(mesaId);
  });

  it('não permite criar mesa em nome de outra pessoa', async () => {
    const b = writeBatch(dbX);
    const ref = doc(collection(dbX, 'mesas'));
    b.set(ref, { nome: 'Falsa', mestreId: mestre.uid, mestreNome: 'x', maxJogadores: 3, codigo: 'AAAA1111', totalJogadores: 0, criadoEm: serverTimestamp() });
    b.set(doc(dbX, 'convites', 'AAAA1111'), { mesaId: ref.id, mestreId: mestre.uid, nomeMesa: 'x', mestreNome: 'x', criadoEm: serverTimestamp() });
    await negado(b.commit());
  });

  it('jogador entra pelo código, vê a mesa; quem não participa não vê', async () => {
    const { mesaId } = await cenarioBase();
    expect((await getDoc(doc(dbA, 'mesas', mesaId))).data()?.totalJogadores).toBe(1);
    await negado(getDoc(doc(dbX, 'mesas', mesaId)));
    await negado(getDocs(collection(dbX, 'mesas', mesaId, 'membros')));
  });

  it('não é possível listar todos os convites', async () => {
    await cenarioBase();
    await negado(getDocs(collection(dbX, 'convites')));
  });

  it('entrar sem o código correto é negado mesmo escrevendo direto no banco', async () => {
    const { mesaId } = await cenarioBase();
    const b = writeBatch(dbX);
    b.set(doc(dbX, 'mesas', mesaId, 'membros', estranho.uid), { uid: estranho.uid, nome: 'X', personagemId: null, codigo: 'ERRADO12', entrouEm: serverTimestamp() });
    b.update(doc(dbX, 'mesas', mesaId), { totalJogadores: increment(1) });
    await negado(b.commit());
  });

  it('não é possível ocupar vaga sem criar o vínculo (nem o contrário)', async () => {
    const { mesaId, codigo } = await cenarioBase();
    await negado(updateDoc(doc(dbX, 'mesas', mesaId), { totalJogadores: increment(1) }));
    await negado(
      setDoc(doc(dbX, 'mesas', mesaId, 'membros', estranho.uid), { uid: estranho.uid, nome: 'X', personagemId: null, codigo, entrouEm: serverTimestamp() }),
    );
  });

  it('respeita o limite de vagas em entradas simultâneas', async () => {
    const { codigo } = await criarMesa(dbMestre, mestre, { nome: 'Lotada', descricao: '', mestreNome: '', maxJogadores: 2, modelo: null });
    const jogadores = ['j1', 'j2', 'j3', 'j4', 'j5'].map((uid) => ({ uid, nome: uid, db: banco(uid) }));
    const resultados = await Promise.allSettled(jogadores.map((j) => entrarNaMesa(j.db, j, codigo)));
    const ok = resultados.filter((r) => r.status === 'fulfilled').length;
    expect(ok).toBe(2);
    let snap: unknown;
    await env.withSecurityRulesDisabled(async (ctx) => {
      const fs = ctx.firestore();
      const mesas = await fs.collection('mesas').get();
      const m = mesas.docs.find((d) => d.data().nome === 'Lotada')!;
      const membros = await fs.collection(`mesas/${m.id}/membros`).get();
      snap = { total: m.data().totalJogadores, membros: membros.size };
    });
    expect(snap).toEqual({ total: 2, membros: 2 });
  });

  it('código substituído deixa de funcionar', async () => {
    const { mesaId, codigo } = await cenarioBase();
    const mesa = paraMesa(mesaId, (await getDoc(doc(dbMestre, 'mesas', mesaId))).data()!);
    const novo = await novoCodigo(dbMestre, mestre, mesa);
    expect(novo).not.toBe(codigo);
    await expect(entrarNaMesa(dbB, jogadorB, codigo)).rejects.toThrow(/Código de convite não encontrado/);
    expect(await entrarNaMesa(dbB, jogadorB, novo)).toBe(mesaId);
  });

  it('o jogador encontra as mesas de que participa (consulta de grupo)', async () => {
    const { mesaId } = await cenarioBase();
    const meus = await getDocs(query(collectionGroup(dbA, 'membros'), where('uid', '==', jogadorA.uid)));
    expect(meus.docs.map((d) => d.ref.parent.parent?.id)).toEqual([mesaId]);
    await negado(getDocs(query(collectionGroup(dbX, 'membros'), where('uid', '==', jogadorA.uid))));
  });

  it('jogador não altera a mesa nem é mestre fora dela', async () => {
    const { mesaId } = await cenarioBase();
    await negado(updateDoc(doc(dbA, 'mesas', mesaId), { nome: 'Hackeada' }));
    await negado(updateDoc(doc(dbA, 'mesas', mesaId), { mestreId: jogadorA.uid }));
  });
});

describe('fichas', () => {
  it('mestre e membros leem a ficha vinculada; terceiros não', async () => {
    const { pid, codigo } = await cenarioBase();
    expect((await getDoc(doc(dbMestre, 'personagens', pid))).data()?.nome).toBe('Ronan');
    await entrarNaMesa(dbB, jogadorB, codigo);
    expect((await getDoc(doc(dbB, 'personagens', pid))).data()?.nome).toBe('Ronan');
    await negado(getDoc(doc(dbX, 'personagens', pid)));
    await negado(getDocs(collection(dbX, 'personagens')));
  });

  it('ficha sem vínculo é privada até para o mestre', async () => {
    const pid = await criarPersonagem(dbA, jogadorA, { nome: 'Solo', modelo: modeloVazio(), pvMax: 10, pdMax: 5 });
    await negado(getDoc(doc(dbMestre, 'personagens', pid)));
  });

  it('outro jogador da mesa não modifica a ficha alheia', async () => {
    const { pid, codigo } = await cenarioBase();
    await entrarNaMesa(dbB, jogadorB, codigo);
    await negado(salvarCampos(dbB, pid, { nome: 'Roubado' }));
    await negado(ajustarRecurso(dbB, jogadorB, pid, 'pv', { tipo: 'delta', valor: -5 }));
  });

  it('não vincula ficha a mesa da qual não participa', async () => {
    const { mesaId } = await cenarioBase();
    const pid = await criarPersonagem(dbX, estranho, { nome: 'Infiltrado', modelo: modeloVazio(), pvMax: 10, pdMax: 5 });
    await negado(updateDoc(doc(dbX, 'personagens', pid), { mesaId }));
  });

  it('jogador não vincula ficha de outra pessoa à própria vaga', async () => {
    const { mesaId, codigo } = await cenarioBase();
    await entrarNaMesa(dbB, jogadorB, codigo);
    const pidAlheio = await criarPersonagem(dbX, estranho, { nome: 'Alheio', modelo: modeloVazio(), pvMax: 10, pdMax: 5 });
    await negado(updateDoc(doc(dbB, 'mesas', mesaId, 'membros', jogadorB.uid), { personagemId: pidAlheio }));
  });

  it('mestre de outra mesa não gerencia a ficha', async () => {
    const { pid } = await cenarioBase();
    const outroMestre: Ator = { uid: 'outro', nome: 'Outro' };
    const dbO = banco(outroMestre.uid);
    await criarMesa(dbO, outroMestre, { nome: 'Outra', descricao: '', mestreNome: '', maxJogadores: 3, modelo: null });
    await negado(ajustarRecurso(dbO, outroMestre, pid, 'pv', { tipo: 'delta', valor: -1 }));
  });
});

describe('PV, PD e histórico', () => {
  it('jogador e mestre alteram PV/PD e o histórico registra autor e valores', async () => {
    const { pid } = await cenarioBase();
    await ajustarRecurso(dbA, jogadorA, pid, 'pv', { tipo: 'delta', valor: -5 });
    await ajustarRecurso(dbMestre, mestre, pid, 'pd', { tipo: 'delta', valor: -3 });
    const ficha = (await getDoc(doc(dbA, 'personagens', pid))).data()!;
    expect(ficha.pv).toEqual({ atual: 25, max: 30 });
    expect(ficha.pd).toEqual({ atual: 12, max: 15 });
    const hist = (await getDocs(collection(dbMestre, 'personagens', pid, 'historico'))).docs.map((d) => d.data());
    expect(hist).toHaveLength(2);
    expect(hist).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ recurso: 'pv', anterior: 30, novo: 25, autorId: 'ana', papel: 'jogador' }),
        expect.objectContaining({ recurso: 'pd', anterior: 15, novo: 12, autorId: 'mestre', papel: 'mestre', autorNome: 'Mestra Helena' }),
      ]),
    );
    await negado(getDocs(collection(dbX, 'personagens', pid, 'historico')));
  });

  it('ajustes simultâneos de mestre e jogador são ambos preservados', async () => {
    const { pid } = await cenarioBase();
    await Promise.all([
      ajustarRecurso(dbA, jogadorA, pid, 'pv', { tipo: 'delta', valor: -5 }),
      ajustarRecurso(dbMestre, mestre, pid, 'pv', { tipo: 'delta', valor: -7 }),
      ajustarRecurso(dbA, jogadorA, pid, 'pv', { tipo: 'delta', valor: -2 }),
    ]);
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.pv.atual).toBe(16);
    const hist = (await getDocs(collection(dbA, 'personagens', pid, 'historico'))).docs.map((d) => d.data());
    expect(hist).toHaveLength(3);
    expect(hist.reduce((s, r) => s + r.delta, 0)).toBe(-14);
  });

  it('PV não muda sem registro de histórico', async () => {
    const { pid } = await cenarioBase();
    await negado(updateDoc(doc(dbA, 'personagens', pid), { 'pv.atual': 1 }));
  });

  it('registro falso (valor anterior adulterado ou sem mudança na ficha) é negado', async () => {
    const { pid } = await cenarioBase();
    const reg = doc(collection(dbA, 'personagens', pid, 'historico'));
    const b = writeBatch(dbA);
    b.update(doc(dbA, 'personagens', pid), { 'pv.atual': 20, ultimoRegistro: reg.id });
    b.set(reg, {
      recurso: 'pv', anterior: 99, novo: 20, delta: -79, max: 30, autorId: 'ana', autorNome: 'Ana', papel: 'jogador', mesaId: null, personagemNome: 'Ronan', criadoEm: serverTimestamp(),
    });
    await negado(b.commit());
    const solto = doc(collection(dbA, 'personagens', pid, 'historico'));
    await negado(
      setDoc(solto, { recurso: 'pv', anterior: 30, novo: 30, delta: 0, max: 30, autorId: 'ana', autorNome: 'Ana', papel: 'jogador', mesaId: null, personagemNome: 'Ronan', criadoEm: serverTimestamp() }),
    );
  });

  it('PV respeita os limites 0..máximo e o máximo só muda por ação explícita', async () => {
    const { pid } = await cenarioBase();
    await ajustarRecurso(dbA, jogadorA, pid, 'pv', { tipo: 'delta', valor: -100 });
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.pv).toEqual({ atual: 0, max: 30 });
    await ajustarRecurso(dbA, jogadorA, pid, 'pv', { tipo: 'delta', valor: 500 });
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.pv).toEqual({ atual: 30, max: 30 });
    await negado(updateDoc(doc(dbA, 'personagens', pid), { pv: { atual: 31, max: 30 } }));
    await definirMaximo(dbA, jogadorA, pid, 'pv', 20);
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.pv).toEqual({ atual: 20, max: 20 });
    await definirMaximo(dbA, jogadorA, pid, 'pv', 35);
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.pv).toEqual({ atual: 20, max: 35 });
  });
});

describe('remoção e saída', () => {
  it('remover jogador encerra o acesso compartilhado e preserva a ficha do titular', async () => {
    const { mesaId, pid } = await cenarioBase();
    const membro = (await getDoc(doc(dbMestre, 'mesas', mesaId, 'membros', jogadorA.uid))).data() as Membro;
    await removerJogador(dbMestre, mesaId, membro);
    await negado(getDoc(doc(dbMestre, 'personagens', pid)));
    await negado(ajustarRecurso(dbMestre, mestre, pid, 'pv', { tipo: 'delta', valor: -1 }));
    await negado(getDoc(doc(dbA, 'mesas', mesaId)));
    const ficha = (await getDoc(doc(dbA, 'personagens', pid))).data()!;
    expect(ficha.nome).toBe('Ronan');
    expect(ficha.mesaId).toBeNull();
    expect((await getDoc(doc(dbMestre, 'mesas', mesaId))).data()!.totalJogadores).toBe(0);
  });

  it('o acesso acaba mesmo se mesaId não for limpo (vínculo apagado)', async () => {
    const { mesaId, pid } = await cenarioBase();
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc(`mesas/${mesaId}/membros/${jogadorA.uid}`).delete();
    });
    await negado(getDoc(doc(dbMestre, 'personagens', pid)));
  });

  it('jogador sai da mesa e a vaga é liberada', async () => {
    const { mesaId, pid } = await cenarioBase();
    await sairDaMesa(dbA, jogadorA, mesaId);
    expect((await getDoc(doc(dbMestre, 'mesas', mesaId))).data()!.totalJogadores).toBe(0);
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.mesaId).toBeNull();
  });

  it('jogador não remove outro jogador', async () => {
    const { mesaId, codigo } = await cenarioBase();
    await entrarNaMesa(dbB, jogadorB, codigo);
    const b = writeBatch(dbB);
    b.delete(doc(dbB, 'mesas', mesaId, 'membros', jogadorA.uid));
    b.update(doc(dbB, 'mesas', mesaId), { totalJogadores: increment(-1) });
    await negado(b.commit());
  });

  it('titular exclui a ficha e o vínculo é desfeito', async () => {
    const { mesaId, pid } = await cenarioBase();
    await negado(excluirPersonagem(dbMestre, mestre, pid));
    await excluirPersonagem(dbA, jogadorA, pid);
    expect((await getDoc(doc(dbA, 'mesas', mesaId, 'membros', jogadorA.uid))).data()!.personagemId).toBeNull();
  });
});

describe('imagens', () => {
  it('aceita miniatura até 100 KiB e recusa acima', async () => {
    const { pid } = await cenarioBase();
    const ok = 'A'.repeat(136536);
    await salvarImagem(dbA, { tipo: 'retrato', personagemId: pid }, { base64: ok, tipo: 'image/jpeg' });
    await negado(salvarImagem(dbA, { tipo: 'retrato', personagemId: pid }, { base64: ok + 'AAAA', tipo: 'image/jpeg' }));
    expect((await getDoc(doc(dbMestre, 'personagens', pid, 'imagens', 'retrato'))).exists()).toBe(true);
    await negado(getDoc(doc(dbX, 'personagens', pid, 'imagens', 'retrato')));
    await negado(salvarImagem(dbX, { tipo: 'retrato', personagemId: pid }, { base64: 'AAAA', tipo: 'image/jpeg' }));
  });

  it('somente o mestre altera a capa', async () => {
    const { mesaId } = await cenarioBase();
    await salvarImagem(dbMestre, { tipo: 'capa', mesaId }, { base64: 'AAAA', tipo: 'image/webp' });
    await negado(salvarImagem(dbA, { tipo: 'capa', mesaId }, { base64: 'AAAA', tipo: 'image/webp' }));
    expect((await getDoc(doc(dbA, 'mesas', mesaId, 'imagens', 'capa'))).exists()).toBe(true);
  });
});

describe('escala de dados (atributos e perícias)', () => {
  const modelo: ModeloRegras = {
    ...modeloVazio('Teste'),
    atributos: [
      { id: 'a1', nome: 'Atributo 1', sigla: 'A1' },
      { id: 'a2', nome: 'Atributo 2', sigla: 'A2' },
    ],
    pericias: [
      { id: 'p1', nome: 'Perícia 1', atributoId: 'a1' },
      { id: 'p2', nome: 'Perícia 2', atributoId: 'a2' },
    ],
  };

  it('ficha nova: perícias em d4, atributos sem dado; aceita os cinco dados', async () => {
    const pid = await criarPersonagem(dbA, jogadorA, { nome: 'Dados', modelo, pvMax: 10, pdMax: 5 });
    let d = (await getDoc(doc(dbA, 'personagens', pid))).data()!;
    expect(d.dadosPericias).toEqual({ p1: 'd4', p2: 'd4' });
    expect(d.dadosAtributos).toEqual({});
    for (const dado of ['d4', 'd6', 'd8', 'd10', 'd12'] as const) await definirDado(dbA, pid, 'atributo', 'a1', dado);
    await definirDado(dbA, pid, 'pericia', 'p2', 'd8');
    d = (await getDoc(doc(dbA, 'personagens', pid))).data()!;
    expect(d.dadosAtributos).toEqual({ a1: 'd12' });
    expect(d.dadosPericias).toEqual({ p1: 'd4', p2: 'd8' });
    await definirDado(dbA, pid, 'atributo', 'a1', null);
    expect((await getDoc(doc(dbA, 'personagens', pid))).data()!.dadosAtributos).toEqual({});
  });

  it('recusa qualquer valor fora de d4, d6, d8, d10 e d12', async () => {
    const pid = await criarPersonagem(dbA, jogadorA, { nome: 'Dados', modelo, pvMax: 10, pdMax: 5 });
    for (const ruim of ['d20', 'D8', 'd3', '8', 8, 6, null, true]) {
      await negado(updateDoc(doc(dbA, 'personagens', pid), { 'dadosAtributos.a1': ruim }));
      await negado(updateDoc(doc(dbA, 'personagens', pid), { 'dadosPericias.p1': ruim }));
    }
    await negado(updateDoc(doc(dbA, 'personagens', pid), { dadosPericias: 'd8' }));
    await negado(updateDoc(doc(dbA, 'personagens', pid), { dadosAtributos: ['d8'] }));
  });

  it('mestre altera o dado do jogador; outro jogador da mesa não', async () => {
    const { codigo, mesaId } = await cenarioBase();
    const pid = await criarPersonagem(dbB, jogadorB, { nome: 'Bia', modelo, pvMax: 10, pdMax: 5 });
    await entrarNaMesa(dbB, jogadorB, codigo);
    await vincularPersonagem(dbB, jogadorB, mesaId, pid);
    await definirDado(dbMestre, pid, 'pericia', 'p1', 'd10');
    expect((await getDoc(doc(dbB, 'personagens', pid))).data()!.dadosPericias.p1).toBe('d10');
    await negado(definirDado(dbA, pid, 'pericia', 'p1', 'd12'));
    await negado(definirDado(dbX, pid, 'atributo', 'a1', 'd12'));
  });

  it('converte ficha antiga com correspondência e preserva/sinaliza o resto', async () => {
    const pid = await criarPersonagem(dbA, jogadorA, { nome: 'Antiga', modelo, pvMax: 10, pdMax: 5 });
    // Simula o formato anterior (valores numéricos e graduação configurável).
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc(`personagens/${pid}`).update({
        atributos: [
          { id: 'a1', nome: 'Atributo 1', sigla: 'A1', valor: 8 },
          { id: 'a2', nome: 'Atributo 2', sigla: 'A2', valor: 3 },
        ],
        pericias: [
          { id: 'p1', nome: 'Perícia 1', atributoId: 'a1', grauId: 'g2', valor: null },
          { id: 'p2', nome: 'Perícia 2', atributoId: 'a2', grauId: 'g9', valor: 5 },
        ],
        regras: { modeloNome: 'Antigo', atributoMin: 0, atributoMax: 5, graus: [{ id: 'g2', nome: 'Especialista', valor: null }, { id: 'g9', nome: 'Veterano', valor: 2 }], periciaComValor: true },
        dadosAtributos: {},
        dadosPericias: {},
      });
    });
    const p = paraPersonagem(pid, (await getDoc(doc(dbA, 'personagens', pid))).data()!);
    expect(p.precisaMigrar).toBe(true);
    await migrarFicha(dbA, p);
    const d = (await getDoc(doc(dbA, 'personagens', pid))).data()!;
    expect(d.dadosAtributos).toEqual({ a1: 'd8' });
    expect(d.dadosPericias).toEqual({ p1: 'd8' });
    expect(d.atributos[1]).toEqual({ id: 'a2', nome: 'Atributo 2', sigla: 'A2', valorAnterior: 'Valor 3', revisar: true });
    expect(d.pericias[1]).toMatchObject({ id: 'p2', revisar: true, valorAnterior: 'Graduação Veterano (2) · Valor 5' });
    expect(d.atributos[0]).not.toHaveProperty('valor');
    expect(d.regras).not.toHaveProperty('graus');
    expect(paraPersonagem(pid, d).precisaMigrar).toBe(false);
  });
});
