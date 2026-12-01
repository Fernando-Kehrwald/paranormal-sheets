import { useEffect, useRef, useState } from 'react';
import type { Unsubscribe } from 'firebase/firestore';
import { db } from '../firebase';
import { ouvirHistorico, ouvirMeusPersonagens, ouvirPersonagem } from '../dados/personagens';
import { ouvirMembros, ouvirMesa, ouvirMesasComoMestre, ouvirParticipacoes } from '../dados/mesas';
import { carregarImagem, type AlvoImagem } from '../dados/imagens';
import { ouvirModelos } from '../dados/usuarios';
import { mensagemErro } from '../dados/erros';
import type { Membro, Mesa, Personagem, RegistroHistorico } from '../tipos';
import type { ModeloRegras } from '../regras/modelo';

export interface Escuta<T> {
  dados: T;
  carregando: boolean;
  erro: string | null;
}

/**
 * Abre uma escuta em tempo real enquanto o componente está montado e a chave
 * não muda; encerra ao sair da tela (evita leituras desnecessárias).
 */
export function useEscuta<T>(
  chave: string | null,
  iniciar: (ok: (v: T) => void, falha: (e: Error) => void) => Unsubscribe,
  inicial: T,
): Escuta<T> {
  const [estado, setEstado] = useState<Escuta<T>>({ dados: inicial, carregando: chave !== null, erro: null });
  const iniciarRef = useRef(iniciar);
  iniciarRef.current = iniciar;
  const inicialRef = useRef(inicial);

  useEffect(() => {
    if (chave === null) {
      setEstado({ dados: inicialRef.current, carregando: false, erro: null });
      return;
    }
    setEstado({ dados: inicialRef.current, carregando: true, erro: null });
    const parar = iniciarRef.current(
      (v) => setEstado({ dados: v, carregando: false, erro: null }),
      (e) => setEstado((s) => ({ ...s, carregando: false, erro: mensagemErro(e) })),
    );
    return () => parar();
  }, [chave]);

  return estado;
}

export function usePersonagem(pid: string | null) {
  const [pendente, setPendente] = useState(false);
  const r = useEscuta<Personagem | null>(
    pid,
    (ok, falha) =>
      ouvirPersonagem(
        db(),
        pid!,
        (p, pend) => {
          setPendente(pend);
          ok(p);
        },
        falha,
      ),
    null,
  );
  return { ...r, pendente };
}

export function useMeusPersonagens(uid: string | null) {
  return useEscuta<Personagem[]>(uid, (ok, falha) => ouvirMeusPersonagens(db(), uid!, ok, falha), []);
}

export function useMesa(mesaId: string | null) {
  return useEscuta<Mesa | null>(mesaId, (ok, falha) => ouvirMesa(db(), mesaId!, ok, falha), null);
}

export function useMembros(mesaId: string | null) {
  return useEscuta<Membro[]>(mesaId, (ok, falha) => ouvirMembros(db(), mesaId!, ok, falha), []);
}

export function useMesasComoMestre(uid: string | null) {
  return useEscuta<Mesa[]>(uid, (ok, falha) => ouvirMesasComoMestre(db(), uid!, ok, falha), []);
}

export function useParticipacoes(uid: string | null) {
  return useEscuta<{ mesaId: string; personagemId: string | null }[]>(
    uid,
    (ok, falha) => ouvirParticipacoes(db(), uid!, ok, falha),
    [],
  );
}

export function useHistorico(pid: string | null, maximo = 50) {
  return useEscuta<RegistroHistorico[]>(
    pid ? `${pid}:${maximo}` : null,
    (ok, falha) => ouvirHistorico(db(), pid!, maximo, ok, falha),
    [],
  );
}

export function useModelos(uid: string | null) {
  return useEscuta<ModeloRegras[]>(uid, (ok, falha) => ouvirModelos(db(), uid!, ok, falha), []);
}

/** Carrega a miniatura sob demanda (documento separado da ficha). */
export function useImagem(alvo: AlvoImagem | null, versao: number): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const chave = alvo ? `${alvo.tipo}:${alvo.tipo === 'retrato' ? alvo.personagemId : alvo.mesaId}:${versao}` : '';
  const alvoRef = useRef(alvo);
  alvoRef.current = alvo;
  useEffect(() => {
    let ativo = true;
    if (!alvoRef.current || !versao) {
      setUrl(null);
      return;
    }
    carregarImagem(db(), alvoRef.current, versao)
      .then((u) => ativo && setUrl(u))
      .catch(() => ativo && setUrl(null));
    return () => {
      ativo = false;
    };
  }, [chave, versao]);
  return url;
}

/** Escuta várias fichas (cartões do painel da mesa). Reabre ao mudar a lista. */
export function usePersonagensVarios(ids: string[]): Record<string, Personagem | null | 'erro'> {
  const [mapa, setMapa] = useState<Record<string, Personagem | null | 'erro'>>({});
  const chave = [...new Set(ids)].sort().join(',');
  useEffect(() => {
    const lista = chave ? chave.split(',') : [];
    setMapa((m) => Object.fromEntries(Object.entries(m).filter(([k]) => lista.includes(k))));
    const paradas = lista.map((id) =>
      ouvirPersonagem(
        db(),
        id,
        (p) => setMapa((m) => ({ ...m, [id]: p })),
        () => setMapa((m) => ({ ...m, [id]: 'erro' })),
      ),
    );
    return () => paradas.forEach((parar) => parar());
  }, [chave]);
  return mapa;
}

/** Histórico combinado das fichas da mesa (apenas registros feitos nesta mesa). */
export function useHistoricoMesa(ids: string[], mesaId: string, porFicha = 40): RegistroHistorico[] {
  const [mapa, setMapa] = useState<Record<string, RegistroHistorico[]>>({});
  const chave = [...new Set(ids)].sort().join(',');
  useEffect(() => {
    const lista = chave ? chave.split(',') : [];
    setMapa({});
    const paradas = lista.map((id) =>
      ouvirHistorico(
        db(),
        id,
        porFicha,
        (regs) => setMapa((m) => ({ ...m, [id]: regs })),
        () => setMapa((m) => ({ ...m, [id]: [] })),
      ),
    );
    return () => paradas.forEach((parar) => parar());
  }, [chave, porFicha]);
  return Object.values(mapa)
    .flat()
    .filter((r) => r.mesaId === mesaId)
    .sort((a, b) => (b.criadoEm?.toMillis() ?? Date.now()) - (a.criadoEm?.toMillis() ?? Date.now()));
}
