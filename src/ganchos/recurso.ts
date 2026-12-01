import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../firebase';
import { ajustarRecurso } from '../dados/personagens';
import { mensagemErro } from '../dados/erros';
import type { Ator, Personagem, RecursoId } from '../tipos';

export type EstadoEnvio = 'ocioso' | 'aguardando' | 'enviando' | 'confirmado' | 'erro';

const ESPERA_MS = 450;

const limitar = (v: number, max: number) => Math.max(0, Math.min(max, v));

/**
 * Controle de PV/PD com fila: cliques rápidos são somados e enviados em uma
 * única transação (um registro no histórico, ex.: "−5"). Enquanto o ajuste
 * não é confirmado pelo servidor, a interface mostra o valor como pendente.
 */
export function useRecurso(p: Personagem | null, recurso: RecursoId, ator: Ator | null) {
  const servidor = p ? p[recurso] : { atual: 0, max: 0 };
  const [, renderizar] = useState(0);
  const fila = useRef(0);
  const emVoo = useRef<{ otimista: number } | null>(null);
  const aguardandoEco = useRef<{ registroId: string; novo: number } | null>(null);
  const [estado, setEstado] = useState<EstadoEnvio>('ocioso');
  const [erro, setErro] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const timerConfirmado = useRef<number | undefined>(undefined);
  const ultimoRegistro = p?.ultimoRegistro ?? '';
  const pid = p?.id ?? null;
  const max = servidor.max;

  // Quando o eco do servidor chega (ou outra alteração mais nova), larga o valor otimista.
  useEffect(() => {
    if (aguardandoEco.current && ultimoRegistro === aguardandoEco.current.registroId) {
      aguardandoEco.current = null;
      renderizar((n) => n + 1);
    }
  }, [ultimoRegistro]);

  const base = (): number => {
    if (emVoo.current) return emVoo.current.otimista;
    if (aguardandoEco.current) return aguardandoEco.current.novo;
    return servidor.atual;
  };
  const exibido = limitar(base() + fila.current, max);

  const estadoRef = useRef({ pid, ator, max, servidorAtual: servidor.atual });
  estadoRef.current = { pid, ator, max, servidorAtual: servidor.atual };
  const baseRef = useRef(base);
  baseRef.current = base;

  const enviar = useCallback(async () => {
    window.clearTimeout(timer.current);
    const { pid: id, ator: quem, max: m } = estadoRef.current;
    if (!id || !quem || emVoo.current || fila.current === 0) return;
    const delta = fila.current;
    fila.current = 0;
    emVoo.current = { otimista: limitar(baseRef.current() + delta, m) };
    setEstado('enviando');
    setErro(null);
    try {
      const r = await ajustarRecurso(db(), quem, id, recurso, { tipo: 'delta', valor: delta });
      aguardandoEco.current = r.registroId ? { registroId: r.registroId, novo: r.novo } : null;
      // Rede lenta: se o eco demorar, confia no próximo instantâneo do servidor.
      if (r.registroId) {
        const reg = r.registroId;
        window.setTimeout(() => {
          if (aguardandoEco.current?.registroId === reg) {
            aguardandoEco.current = null;
            renderizar((n) => n + 1);
          }
        }, 4000);
      }
      emVoo.current = null;
      if (fila.current !== 0) {
        setEstado('aguardando');
        timer.current = window.setTimeout(() => void enviarRef.current(), 50);
      } else {
        setEstado('confirmado');
        window.clearTimeout(timerConfirmado.current);
        timerConfirmado.current = window.setTimeout(() => setEstado((s) => (s === 'confirmado' ? 'ocioso' : s)), 2200);
      }
    } catch (e) {
      emVoo.current = null;
      fila.current = 0;
      setErro(mensagemErro(e));
      setEstado('erro');
    }
    renderizar((n) => n + 1);
  }, [recurso]);
  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;

  const ajustar = useCallback((delta: number) => {
    const m = estadoRef.current.max;
    const atualExibido = limitar(baseRef.current() + fila.current, m);
    const alvo = limitar(atualExibido + Math.trunc(delta), m);
    if (alvo === atualExibido) return;
    fila.current += alvo - atualExibido;
    setErro(null);
    if (!emVoo.current) setEstado('aguardando');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void enviarRef.current(), ESPERA_MS);
    renderizar((n) => n + 1);
  }, []);

  const definir = useCallback(
    (valor: number) => {
      const m = estadoRef.current.max;
      const atualExibido = limitar(baseRef.current() + fila.current, m);
      ajustar(limitar(Math.trunc(valor), m) - atualExibido);
    },
    [ajustar],
  );

  /** Envia já o que estiver na fila (botão "Salvar"/ao sair da tela). */
  const confirmarAgora = useCallback(() => void enviarRef.current(), []);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(timerConfirmado.current);
      // Não perde cliques ao fechar a tela: envia o que ficou na fila.
      if (fila.current !== 0) void enviarRef.current();
    },
    [],
  );

  const pendente = fila.current !== 0 || emVoo.current !== null || aguardandoEco.current !== null;
  return { exibido, max, estado, erro, pendente, ajustar, definir, confirmarAgora, valorServidor: servidor.atual };
}
