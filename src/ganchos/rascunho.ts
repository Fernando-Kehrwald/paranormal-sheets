import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../firebase';
import { salvarCampos, type CamposEditaveis } from '../dados/personagens';
import { mensagemErro } from '../dados/erros';
import type { Personagem } from '../tipos';

export type EstadoSalvamento = 'salvo' | 'editando' | 'salvando' | 'erro';

const PAUSA_MS = 900;

/**
 * Edição da ficha com salvamento automático após uma breve pausa na digitação.
 * Campos alterados localmente ficam por cima do valor do servidor até serem
 * confirmados; os demais acompanham o tempo real normalmente.
 */
export function useRascunhoFicha(p: Personagem | null) {
  const [rascunho, setRascunho] = useState<CamposEditaveis>({});
  const [estado, setEstado] = useState<EstadoSalvamento>('salvo');
  const [erro, setErro] = useState<string | null>(null);
  const [salvoEm, setSalvoEm] = useState<Date | null>(null);
  const rascunhoRef = useRef(rascunho);
  rascunhoRef.current = rascunho;
  const salvando = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const pid = p?.id ?? null;
  const pidRef = useRef(pid);

  // Trocar de ficha descarta rascunhos da anterior (já salvos no unmount/flush).
  useEffect(() => {
    if (pidRef.current !== pid) {
      pidRef.current = pid;
      setRascunho({});
      setEstado('salvo');
      setErro(null);
    }
  }, [pid]);

  const ficha = useMemo(() => (p ? ({ ...p, ...rascunho } as Personagem) : null), [p, rascunho]);

  const salvarAgora = useCallback(async () => {
    window.clearTimeout(timer.current);
    const id = pidRef.current;
    const enviar = rascunhoRef.current;
    if (!id || salvando.current || Object.keys(enviar).length === 0) return;
    salvando.current = true;
    setEstado('salvando');
    try {
      await salvarCampos(db(), id, enviar);
      // Remove do rascunho apenas o que não mudou durante o envio.
      setRascunho((atual) => {
        const resto: Record<string, unknown> = { ...atual };
        for (const k of Object.keys(enviar) as (keyof CamposEditaveis)[]) {
          if (atual[k] === enviar[k]) delete resto[k];
        }
        return resto as CamposEditaveis;
      });
      setErro(null);
      setSalvoEm(new Date());
      setEstado('salvo');
    } catch (e) {
      setErro(mensagemErro(e));
      setEstado('erro');
    } finally {
      salvando.current = false;
    }
    if (pidRef.current === id && Object.keys(rascunhoRef.current).some((k) => rascunhoRef.current[k as keyof CamposEditaveis] !== enviar[k as keyof CamposEditaveis])) {
      timer.current = window.setTimeout(() => void salvarRef.current(), PAUSA_MS);
    }
  }, []);
  const salvarRef = useRef(salvarAgora);
  salvarRef.current = salvarAgora;

  const alterar = useCallback((campos: CamposEditaveis) => {
    setRascunho((r) => ({ ...r, ...campos }));
    setEstado('editando');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void salvarRef.current(), PAUSA_MS);
  }, []);

  // Salva ao sair da tela ou fechar a aba.
  useEffect(() => {
    const antesDeSair = (ev: BeforeUnloadEvent) => {
      if (Object.keys(rascunhoRef.current).length) {
        void salvarRef.current();
        ev.preventDefault();
      }
    };
    window.addEventListener('beforeunload', antesDeSair);
    return () => {
      window.removeEventListener('beforeunload', antesDeSair);
      window.clearTimeout(timer.current);
      if (Object.keys(rascunhoRef.current).length) void salvarRef.current();
    };
  }, []);

  const temAlteracoes = Object.keys(rascunho).length > 0;
  return { ficha, alterar, salvarAgora, estado: temAlteracoes && estado === 'salvo' ? 'editando' : estado, erro, salvoEm, temAlteracoes };
}
