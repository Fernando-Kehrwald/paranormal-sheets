import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore';

/** Limite das miniaturas: 100 KiB binários (o mesmo valor é validado nas regras). */
export const LIMITE_IMAGEM_BYTES = 100 * 1024;

export type AlvoImagem = { tipo: 'retrato'; personagemId: string } | { tipo: 'capa'; mesaId: string };

function referencia(db: Firestore, alvo: AlvoImagem) {
  return alvo.tipo === 'retrato'
    ? doc(db, 'personagens', alvo.personagemId, 'imagens', 'retrato')
    : doc(db, 'mesas', alvo.mesaId, 'imagens', 'capa');
}

export interface ImagemCodificada {
  base64: string;
  tipo: 'image/jpeg' | 'image/webp' | 'image/png';
}

export async function salvarImagem(db: Firestore, alvo: AlvoImagem, img: ImagemCodificada): Promise<void> {
  await setDoc(referencia(db, alvo), { dados: img.base64, tipo: img.tipo, atualizadoEm: serverTimestamp() });
}

export async function removerImagem(db: Firestore, alvo: AlvoImagem): Promise<void> {
  await deleteDoc(referencia(db, alvo));
}

// Cache em memória por sessão: chave inclui a versão para invalidar ao trocar.
const cache = new Map<string, string | null>();

export async function carregarImagem(db: Firestore, alvo: AlvoImagem, versao: number): Promise<string | null> {
  if (!versao) return null;
  const chave = `${alvo.tipo}:${alvo.tipo === 'retrato' ? alvo.personagemId : alvo.mesaId}:${versao}`;
  if (cache.has(chave)) return cache.get(chave) ?? null;
  const s = await getDoc(referencia(db, alvo));
  const url = s.exists() ? `data:${s.data().tipo};base64,${s.data().dados}` : null;
  cache.set(chave, url);
  return url;
}
