import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, CloudOff, Info, Loader2, X } from 'lucide-react';
import { iniciais } from '../lib/formato';

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

// ------------------------------------------------------------------ avisos
type TipoAviso = 'sucesso' | 'erro' | 'info';
interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
}
const ContextoAvisos = createContext<(texto: string, tipo?: TipoAviso) => void>(() => {});

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const avisar = useCallback((texto: string, tipo: TipoAviso = 'info') => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a.slice(-3), { id, texto, tipo }]);
    window.setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === 'erro' ? 6000 : 3500);
  }, []);
  return (
    <ContextoAvisos.Provider value={avisar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === 'erro' ? 'alert' : 'status'}
            className={cx(
              'surgir pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-xl backdrop-blur',
              a.tipo === 'erro' && 'border-sangue-vivo/70 bg-[#2a0f0f]/95 text-red-100',
              a.tipo === 'sucesso' && 'border-sucesso/50 bg-[#0f2117]/95 text-green-50',
              a.tipo === 'info' && 'border-borda-forte bg-painel-2/95 text-texto',
            )}
          >
            {a.tipo === 'erro' ? (
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            ) : a.tipo === 'sucesso' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <Info className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="flex-1">{a.texto}</span>
          </div>
        ))}
      </div>
    </ContextoAvisos.Provider>
  );
}

export const useAvisos = () => useContext(ContextoAvisos);

// --------------------------------------------------------------- estrutura
export function Cartao({ children, className, documento }: { children: ReactNode; className?: string; documento?: boolean }) {
  return <section className={cx('cartao', documento && 'cartao-documento', className)}>{children}</section>;
}

export function TituloSecao({ children, acao, icone }: { children: ReactNode; acao?: ReactNode; icone?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-titulo text-xl font-semibold text-texto">
        {icone && <span className="text-sangue-claro">{icone}</span>}
        {children}
      </h2>
      {acao}
    </div>
  );
}

export function Divisoria({ children }: { children?: ReactNode }) {
  return (
    <div className="divisoria my-5" aria-hidden>
      <span className="text-xs text-papel-escuro">{children ?? '✦'}</span>
    </div>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-suave" role="status">
      <Loader2 className="size-5 animate-spin" />
      <span>{texto}</span>
    </div>
  );
}

export function Vazio({ icone, titulo, children, acao }: { icone?: ReactNode; titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-borda-forte px-6 py-10 text-center">
      {icone && <div className="text-papel-escuro">{icone}</div>}
      <p className="font-titulo text-lg text-texto">{titulo}</p>
      {children && <div className="max-w-md text-sm text-suave">{children}</div>}
      {acao}
    </div>
  );
}

export function MensagemErro({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-sangue-vivo/60 bg-sangue/15 px-3 py-2 text-sm text-red-100">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Campo({
  rotulo,
  dica,
  children,
  className,
}: {
  rotulo: string;
  dica?: ReactNode;
  children: (id: string) => ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="rotulo">
        {rotulo}
      </label>
      {children(id)}
      {dica && <p className="text-xs text-apagado">{dica}</p>}
    </div>
  );
}

// ------------------------------------------------------------------- modal
export function Modal({
  aberto,
  aoFechar,
  titulo,
  children,
  largura = 'max-w-lg',
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  largura?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', tecla);
    const anterior = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, textarea, select, button:not([data-fechar])')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', tecla);
      document.body.style.overflow = '';
      anterior?.focus?.();
    };
  }, [aberto, aoFechar]);
  if (!aberto) return null;
  // Portal no <body>: um ancestral com transform/animação não pode prender o modal.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={aoFechar}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onMouseDown={(e) => e.stopPropagation()}
        className={cx('cartao cartao-documento surgir max-h-[92dvh] w-full overflow-y-auto rolagem-fina rounded-b-none p-5 sm:rounded-xl sm:p-6', largura)}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-titulo text-xl font-semibold">{titulo}</h2>
          <button data-fechar className="botao-fantasma -mr-2 -mt-1 px-2" onClick={aoFechar} aria-label="Fechar">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Confirmar({
  aberto,
  titulo,
  texto,
  rotuloConfirmar,
  perigo,
  aoConfirmar,
  aoCancelar,
}: {
  aberto: boolean;
  titulo: string;
  texto: ReactNode;
  rotuloConfirmar: string;
  perigo?: boolean;
  aoConfirmar: () => Promise<void> | void;
  aoCancelar: () => void;
}) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal aberto={aberto} aoFechar={aoCancelar} titulo={titulo} largura="max-w-md">
      <div className="text-sm text-suave">{texto}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="botao-secundario" onClick={aoCancelar} disabled={ocupado}>
          Cancelar
        </button>
        <button
          className={perigo ? 'botao-perigo' : 'botao-primario'}
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              await aoConfirmar();
            } finally {
              setOcupado(false);
            }
          }}
        >
          {ocupado && <Loader2 className="size-4 animate-spin" />}
          {rotuloConfirmar}
        </button>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------- retrato
export function Retrato({
  url,
  nome,
  tamanho = 'md',
  className,
}: {
  url: string | null;
  nome: string;
  tamanho?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const dims = { sm: 'size-10 text-sm', md: 'size-14 text-base', lg: 'size-24 text-2xl', xl: 'size-20 text-xl sm:size-32 sm:text-3xl lg:size-36' }[tamanho];
  return (
    <div
      className={cx(
        'relative shrink-0 overflow-hidden rounded-xl border border-borda-forte bg-gradient-to-br from-musgo-claro to-fundo shadow-inner',
        dims,
        className,
      )}
    >
      {url ? (
        <img src={url} alt={`Retrato de ${nome}`} className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center font-titulo font-semibold text-papel-escuro" aria-label={`Sem retrato: ${nome}`}>
          {iniciais(nome)}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/5" />
    </div>
  );
}

// -------------------------------------------------------- barra de recurso
export function BarraRecurso({ atual, max, recurso, pendente }: { atual: number; max: number; recurso: 'pv' | 'pd'; pendente?: boolean }) {
  const pct = max > 0 ? Math.round((atual / max) * 100) : 0;
  const critico = recurso === 'pv' && pct <= 25;
  return (
    <div
      className={cx('barra-recurso h-2.5 w-full overflow-hidden rounded-full bg-black/60 ring-1 ring-inset ring-white/5', pendente && 'opacity-80')}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={atual}
      aria-label={recurso === 'pv' ? 'Pontos de Vida' : 'Pontos de Determinação'}
    >
      <div
        className={cx(
          'h-full rounded-full',
          recurso === 'pv'
            ? critico
              ? 'bg-gradient-to-r from-[#5c0d0d] to-sangue-claro'
              : 'bg-gradient-to-r from-sangue to-sangue-claro'
            : 'bg-gradient-to-r from-papel-escuro to-osso',
          pendente && 'bg-[length:12px_12px] [background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.18)_0_4px,transparent_4px_8px)]',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ------------------------------------------------------- estado de conexão
export function IndicadorConexao() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 bg-alerta/90 px-3 py-1.5 text-xs font-semibold text-black">
      <CloudOff className="size-4" /> Sem conexão — as alterações de texto serão enviadas quando a internet voltar. PV e PD precisam de conexão.
    </div>
  );
}
