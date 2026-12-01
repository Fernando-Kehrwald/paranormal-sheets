import { Brain, Dumbbell, Eye, Hexagon, HeartPulse, Minus, Plus, Wind } from 'lucide-react';
import type { ReactNode } from 'react';
import { limitar, type PropsSecao } from './comum';
import { Vazio } from '../ui';

/** Ícone escolhido pelo nome do atributo (apenas visual; os atributos vêm do modelo). */
function iconeAtributo(nome: string): ReactNode {
  const n = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const cls = 'size-4';
  if (/forc/.test(n)) return <Dumbbell className={cls} />;
  if (/agil|destr/.test(n)) return <Wind className={cls} />;
  if (/intel|raci|ment/.test(n)) return <Brain className={cls} />;
  if (/presen|caris|vont/.test(n)) return <Eye className={cls} />;
  if (/vigor|const|resist/.test(n)) return <HeartPulse className={cls} />;
  return <Hexagon className={cls} />;
}

export function Atributos({ ficha, alterar, editavel }: PropsSecao) {
  const { atributoMin: min, atributoMax: max } = ficha.regras;
  if (ficha.atributos.length === 0) {
    return (
      <Vazio icone={<Hexagon className="size-7" />} titulo="Nenhum atributo definido">
        Os atributos vêm do modelo de regras (material Alpha de Ordem Paranormal 2). Aplique um modelo preenchido ou adicione-os em
        <strong> Configurações → Estrutura da ficha</strong>.
      </Vazio>
    );
  }
  const definir = (id: string, valor: number) =>
    alterar({ atributos: ficha.atributos.map((a) => (a.id === id ? { ...a, valor: limitar(valor, min, max) } : a)) });

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6">
      {ficha.atributos.map((a) => (
        <div key={a.id} className="ficha-bloco flex flex-col items-center rounded-xl border px-2 pb-3 pt-3 text-center" data-atributo={a.id}>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-suave">
            <span className="ficha-acento">{iconeAtributo(a.nome)}</span>
            {a.sigla}
          </span>
          <input
            type="number"
            inputMode="numeric"
            value={a.valor}
            disabled={!editavel}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!Number.isNaN(v)) definir(a.id, v);
            }}
            aria-label={`Valor de ${a.nome}`}
            className="my-1 w-20 bg-transparent text-center font-titulo text-4xl font-bold tabular-nums text-texto outline-none focus:text-white disabled:opacity-100"
          />
          <span className="mb-2 line-clamp-1 text-xs text-suave">{a.nome}</span>
          {editavel && (
            <div className="flex gap-1.5">
              <button
                type="button"
                className="botao-secundario size-9 p-0"
                onClick={() => definir(a.id, a.valor - 1)}
                disabled={min !== null && a.valor <= min}
                aria-label={`Diminuir ${a.nome}`}
              >
                <Minus className="size-4" />
              </button>
              <button
                type="button"
                className="botao-secundario size-9 p-0"
                onClick={() => definir(a.id, a.valor + 1)}
                disabled={max !== null && a.valor >= max}
                aria-label={`Aumentar ${a.nome}`}
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
