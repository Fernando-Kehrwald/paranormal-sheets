import { useId } from 'react';
import { GraduationCap, Info } from 'lucide-react';
import { DADOS, ESCALA_ATRIBUTOS, ESCALA_PERICIAS, periciaTreinada, type Dado } from '../regras/dados';
import { cx } from './ui';

export type TipoEscala = 'atributo' | 'pericia';

const escala = (tipo: TipoEscala) => (tipo === 'atributo' ? ESCALA_ATRIBUTOS : ESCALA_PERICIAS);

/** Silhueta de cada dado, no estilo dos ícones da escala do material. */
const FORMAS: Record<Dado, string> = {
  d4: 'M12 2.5 L22 20.5 L2 20.5 Z',
  d6: 'M3.5 3.5 H20.5 V20.5 H3.5 Z',
  d8: 'M12 1.5 L22.5 12 L12 22.5 L1.5 12 Z',
  d10: 'M12 1.5 L22 10 L12 22.5 L2 10 Z',
  d12: 'M12 1.5 L22.5 9.2 L18.5 21.5 H5.5 L1.5 9.2 Z',
};

export function IconeDado({ dado, className, preenchido = true }: { dado: Dado; className?: string; preenchido?: boolean }) {
  const numero = dado.slice(1);
  return (
    <svg viewBox="0 0 24 24" className={cx('shrink-0', className)} aria-hidden>
      <path d={FORMAS[dado]} fill={preenchido ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <text
        x="12"
        y={dado === 'd4' ? 17.4 : 15.6}
        textAnchor="middle"
        fontSize={numero.length > 1 ? 7.2 : 8.5}
        fontWeight="700"
        fontFamily="Inter, sans-serif"
        fill={preenchido ? 'var(--color-fundo)' : 'currentColor'}
      >
        {numero}
      </text>
    </svg>
  );
}

/** "d8 · Especialista" com o ícone; para perícias, indica se é treinada. */
export function RotuloDado({ dado, tipo, compacto }: { dado: Dado | null | undefined; tipo: TipoEscala; compacto?: boolean }) {
  if (!dado) return <span className="text-sm text-apagado">Sem dado</span>;
  const degrau = escala(tipo)[dado];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5" data-dado={dado}>
      <span className="inline-flex items-center gap-1.5 font-semibold text-texto">
        <IconeDado dado={dado} className="ficha-acento size-4" />
        <span>
          {dado} · {degrau.nome}
        </span>
      </span>
      {tipo === 'pericia' && periciaTreinada(dado) && !compacto && <SeloTreinada />}
    </span>
  );
}

export function SeloTreinada() {
  return (
    <span className="etiqueta border-sucesso/50 bg-sucesso/10 py-0 text-[11px] text-sucesso" data-treinada>
      <GraduationCap className="size-3" /> Treinada
    </span>
  );
}

/**
 * Seletor com as cinco opções na ordem d4, d6, d8, d10, d12. Serve apenas para
 * registrar o dado da ficha (as rolagens são físicas).
 */
export function SeletorDado({
  valor,
  tipo,
  aoEscolher,
  desabilitado,
  rotulo,
  tamanho = 'md',
}: {
  valor: Dado | null | undefined;
  tipo: TipoEscala;
  aoEscolher: (d: Dado) => void;
  desabilitado?: boolean;
  /** Nome acessível, ex.: "Dado de Agilidade". */
  rotulo: string;
  tamanho?: 'sm' | 'md';
}) {
  const e = escala(tipo);
  return (
    <div role="radiogroup" aria-label={rotulo} className={cx('inline-flex rounded-lg border border-borda bg-fundo/60 p-0.5', desabilitado && 'opacity-70')}>
      {DADOS.map((d) => {
        const ativo = valor === d;
        return (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={ativo}
            aria-label={`${d} — ${e[d].nome}`}
            title={`${d} — ${e[d].nome}: ${e[d].descricao}`}
            disabled={desabilitado}
            onClick={() => !ativo && aoEscolher(d)}
            className={cx(
              'flex items-center justify-center gap-1 rounded-md font-semibold tabular-nums transition-colors disabled:cursor-not-allowed',
              tamanho === 'sm' ? 'h-8 min-w-10 px-1.5 text-xs' : 'h-10 min-w-11 px-2 text-sm',
              ativo ? 'bg-sangue/80 text-white shadow-inner' : 'text-suave enabled:hover:bg-painel-3 enabled:hover:text-texto',
            )}
          >
            <IconeDado dado={d} className={tamanho === 'sm' ? 'hidden size-3.5 sm:block' : 'size-4'} preenchido={ativo} />
            {d}
          </button>
        );
      })}
    </div>
  );
}

/** Tabela da escala para consulta no editor. */
export function TabelaEscala({ tipo }: { tipo: TipoEscala }) {
  const e = escala(tipo);
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-borda text-[11px] uppercase tracking-[0.15em] text-suave">
          <th className="py-1.5 pr-3 font-semibold">Dado</th>
          <th className="py-1.5 pr-3 font-semibold">{tipo === 'atributo' ? 'Classificação' : 'Graduação'}</th>
          <th className="py-1.5 font-semibold">Descrição</th>
        </tr>
      </thead>
      <tbody>
        {DADOS.map((d) => (
          <tr key={d} className="border-b border-borda/60 align-top last:border-0">
            <td className="py-2 pr-3">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <IconeDado dado={d} className="ficha-acento size-4" />
                {d}
              </span>
            </td>
            <td className="py-2 pr-3 font-medium text-texto">
              {e[d].nome}
              {tipo === 'pericia' && periciaTreinada(d) && <span className="ml-1.5 align-middle text-[11px] text-sucesso">(treinada)</span>}
            </td>
            <td className="py-2 text-suave">{e[d].descricao}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Bloco recolhível "Consultar escala" usado nas seções da ficha e no editor de modelos. */
export function ConsultaEscala({ tipo, abertoInicial }: { tipo: TipoEscala; abertoInicial?: boolean }) {
  const id = useId();
  return (
    <details className="rounded-lg border border-borda bg-fundo/40 px-3 py-2" open={abertoInicial} aria-labelledby={id}>
      <summary id={id} className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-suave hover:text-texto">
        <Info className="size-4" />
        {tipo === 'atributo' ? 'Consultar a escala dos atributos' : 'Consultar a escala das perícias'}
      </summary>
      <div className="mt-2">
        <p className="mb-2 text-xs text-apagado">
          {tipo === 'atributo'
            ? 'Atributos operam em uma escala que vai de d4 a d12.'
            : 'Assim como atributos, perícias operam em uma escala que vai de d4 a d12. O treinamento começa no d6.'}
        </p>
        <TabelaEscala tipo={tipo} />
      </div>
    </details>
  );
}
