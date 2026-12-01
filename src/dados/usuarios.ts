import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { normalizarModelo, type ModeloRegras } from '../regras/modelo';

export async function garantirPerfil(db: Firestore, uid: string, nome: string): Promise<string> {
  const ref = doc(db, 'usuarios', uid);
  const s = await getDoc(ref);
  if (s.exists() && typeof s.data().nome === 'string' && s.data().nome) return s.data().nome as string;
  const final = nome.trim().slice(0, 80) || 'Agente';
  await setDoc(ref, { nome: final, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
  return final;
}

export async function salvarNomePerfil(db: Firestore, uid: string, nome: string): Promise<void> {
  const ref = doc(db, 'usuarios', uid);
  const s = await getDoc(ref);
  await setDoc(ref, {
    nome: nome.trim().slice(0, 80),
    criadoEm: s.exists() ? s.data().criadoEm : serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  });
}

export function ouvirModelos(
  db: Firestore,
  uid: string,
  aoMudar: (m: ModeloRegras[]) => void,
  aoErrar: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'usuarios', uid, 'modelos'),
    (s) => aoMudar(s.docs.map((d) => normalizarModelo(d.data(), d.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))),
    aoErrar,
  );
}

export async function salvarModelo(db: Firestore, uid: string, m: ModeloRegras): Promise<string> {
  const ref = m.id ? doc(db, 'usuarios', uid, 'modelos', m.id) : doc(collection(db, 'usuarios', uid, 'modelos'));
  await setDoc(ref, { ...m, id: ref.id, nome: m.nome.slice(0, 120) || 'Modelo sem nome' });
  return ref.id;
}

export async function excluirModelo(db: Firestore, uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, 'usuarios', uid, 'modelos', id));
}
