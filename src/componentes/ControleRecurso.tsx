import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Flame, Heart, Loader2, Minus, Plus, TriangleAlert } from 'lucide-react';
import { useRecurso, type EstadoEnvio } from '../ganchos/recurso';
import type { Ator, Personagem, RecursoId } from '../tipos';
import { NOMES_RECURSO } from '../tipos';
import { BarraRecurso, cx } from './ui';

export function IconeRecurso({ recurso, className }: { recurso: RecursoId; className?: string }) {
  return recurso === 'pv' ? <Heart className={className} /> : <Flame className={className} />;
}

export function SeloEnvio({ estado, erro }: { estado: EstadoEnvio; erro?: string | null }) {
  if (estado === 'ocioso') return null;
  const conf = {
    aguardando: { icone: <Clock className="size-3.5" />, texto: 'Pendente', cor: 'border-alerta/60 text-alerta' },
    enviando: { icone: <Loader2 className="size-3.5 animate-spin" />, texto: 'Enviando…', cor: 'border-alerta/60 text-alerta' },
    confirmado: { icone: <Check className="size-3.5" />, texto: 'Confirmado', cor: 'border-sucesso/60 text-sucesso' },
    erro: { icone: <TriangleAlert className="size-3.5" />, texto: 'Não salvo', cor: 'border-sangue-claro/70 text-sangue-claro' },
  }[estado];
  return (
    <span className={cx('etiqueta surgir bg-black/30', conf.cor)} title={erro ?? undefined} data-estado-envio={estado}>
      {conf.icone}
      {conf.texto}
    </span>
  );
}

/** Pisca o número em vermelho (dano) ou verde (cura) quando o valor muda. */
function usePulso(valor: number) {
  const anterior = useRef(valor);
  const [classe, setClasse] = useState('');
  const [chave, setChave] = useState(0);
  useEffect(() => {
    if (valor !== anterior.current) {
      setClasse(valor < anterior.current ? 'pulso-dano' : 'pulso-cura');
      setChave((k) => k + 1);
      anterior.current = valor;
    }
  }, [valor]);
  return { classe, chave };
}

/**
 * Painel grande de PV/PD para a ficha: botões amplos para uso rápido na mesa,
 * quantidade configurável, definição manual e indicação de pendente/confirmado.
 */
export function ControleRecurso({
  personagem,
  recurso,
  ator,
  somenteLeitura,
  aoEditarMaximo,
}: {
  personagem: Personagem;
  recurso: RecursoId;
  ator: Ator | null;
  somenteLeitura?: boolean;
  aoEditarMaximo?: () => void;
}) {
  const r = useRecurso(personagem, recurso, ator);
  const [quantidade, setQuantidade] = useState('1');
  const [definindo, setDefinindo] = useState<string | null>(null);
  const pulso = usePulso(r.exibido);
  const qtd = Math.max(1, Math.min(999, parseInt(quantidade, 10) || 1));
  const nome = NOMES_RECURSO[recurso];

  return (
    <div
      className={cx('ficha-bloco rounded-xl border p-4', (r.estado === 'aguardando' || r.estado === 'enviando') && 'pendente-borda')}
      data-recurso={recurso}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="rotulo flex items-center gap-1.5">
            <IconeRecurso recurso={recurso} className={cx('size-3.5', recurso === 'pv' ? 'text-sangue-claro' : 'text-osso')} />
            {nome.nome}
          </p>
          <div className="mt-1 flex items-baseline gap-1">
            {definindo !== null ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = parseInt(definindo, 10);
                  if (!Number.isNaN(v)) r.definir(v);
                  setDefinindo(null);
                }}
                className="flex items-center gap-1"
              >
                <input
                  autoFocus
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={r.max}
                  value={definindo}
                  onChange={(e) => setDefinindo(e.target.value)}
                  onBlur={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v)) r.definir(v);
                    setDefinindo(null);
                  }}
                  aria-label={`Definir ${nome.sigla} atual`}
                  className="campo w-20 py-1 text-2xl font-bold"
                />
              </form>
            ) : (
              <button
                type="button"
                disabled={somenteLeitura}
                onClick={() => setDefinindo(String(r.exibido))}
                title={somenteLeitura ? undefined : `Clique para digitar o ${nome.sigla} atual`}
                className="rounded-md px-1 -mx-1 text-left hover:bg-white/5 disabled:hover:bg-transparent"
              >
                <span key={pulso.chave} className={cx('inline-block font-titulo text-4xl font-bold tabular-nums', pulso.classe)} data-valor-atual>
                  {r.exibido}
                </span>
              </button>
            )}
            <span className="text-lg text-suave tabular-nums">/</span>
            <button
              type="button"
              disabled={somenteLeitura || !aoEditarMaximo}
              onClick={aoEditarMaximo}
              className="rounded px-0.5 text-lg text-suave tabular-nums hover:text-texto disabled:hover:text-suave"
              title={aoEditarMaximo && !somenteLeitura ? `Alterar ${nome.sigla} máximo` : undefined}
              data-valor-maximo
            >
              {r.max}
            </button>
          </div>
        </div>
        <SeloEnvio estado={r.estado} erro={r.erro} />
      </div>
      <div className="mt-3">
        <BarraRecurso atual={r.exibido} max={r.max} recurso={recurso} pendente={r.pendente} />
      </div>
      {!somenteLeitura && (
        <>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
            <button
              type="button"
              onClick={() => r.ajustar(-qtd)}
              disabled={r.exibido <= 0}
              className="botao-secundario h-14 min-w-0 px-2 text-base hover:border-sangue-claro/60 hover:text-sangue-claro"
              aria-label={`Diminuir ${qtd} ${nome.sigla}`}
            >
              <Minus className="size-5" /> {qtd}
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              aria-label={`Quantidade de ${nome.sigla} por clique`}
              className="campo h-14 w-14 px-1 text-center text-lg font-semibold"
            />
            <button
              type="button"
              onClick={() => r.ajustar(qtd)}
              disabled={r.exibido >= r.max}
              className="botao-secundario h-14 min-w-0 px-2 text-base hover:border-sucesso/60 hover:text-sucesso"
              aria-label={`Aumentar ${qtd} ${nome.sigla}`}
            >
              <Plus className="size-5" /> {qtd}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[1, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuantidade(String(n))}
                className={cx('etiqueta border-borda-forte', qtd === n ? 'bg-painel-3 text-texto' : 'text-suave hover:text-texto')}
              >
                {n}
              </button>
            ))}
            {r.erro && <span className="text-xs text-sangue-claro">{r.erro}</span>}
          </div>
        </>
      )}
    </div>
  );
}

/** Versão compacta para os cartões do painel do mestre. */
export function ControleRecursoCompacto({
  personagem,
  recurso,
  ator,
  somenteLeitura,
  passo = 1,
}: {
  personagem: Personagem;
  recurso: RecursoId;
  ator: Ator | null;
  somenteLeitura?: boolean;
  passo?: number;
}) {
  const r = useRecurso(personagem, recurso, ator);
  const pulso = usePulso(r.exibido);
  const sigla = NOMES_RECURSO[recurso].sigla;
  return (
    <div data-recurso={recurso} className={cx('rounded-lg p-1.5', (r.estado === 'aguardando' || r.estado === 'enviando') && 'pendente-borda')}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-xs font-semibold tracking-widest text-suave">
          <IconeRecurso recurso={recurso} className={cx('size-3.5', recurso === 'pv' ? 'text-sangue-claro' : 'text-osso')} />
          {sigla}
        </span>
        <span className="flex items-center gap-2">
          <SeloEnvio estado={r.estado} erro={r.erro} />
          <span className="tabular-nums text-sm">
            <span key={pulso.chave} className={cx('inline-block font-bold text-texto', pulso.classe)} data-valor-atual>
              {r.exibido}
            </span>
            <span className="text-suave">/{r.max}</span>
          </span>
        </span>
      </div>
      <div className="flex items-center gap-2">
        {!somenteLeitura && (
          <button
            type="button"
            className="botao-secundario size-10 shrink-0 p-0"
            onClick={() => r.ajustar(-passo)}
            disabled={r.exibido <= 0}
            aria-label={`Diminuir ${passo} ${sigla} de ${personagem.nome}`}
          >
            <Minus className="size-4" />
          </button>
        )}
        <div className="flex-1">
          <BarraRecurso atual={r.exibido} max={r.max} recurso={recurso} pendente={r.pendente} />
        </div>
        {!somenteLeitura && (
          <button
            type="button"
            className="botao-secundario size-10 shrink-0 p-0"
            onClick={() => r.ajustar(passo)}
            disabled={r.exibido >= r.max}
            aria-label={`Aumentar ${passo} ${sigla} de ${personagem.nome}`}
          >
            <Plus className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
