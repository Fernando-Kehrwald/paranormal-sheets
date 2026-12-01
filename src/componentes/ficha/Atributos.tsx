import { AlertTriangle, Brain, Dumbbell, Eye, Hexagon, HeartPulse, Wind } from 'lucide-react';
import type { ReactNode } from 'react';
import { ESCALA_ATRIBUTOS } from '../../regras/dados';
import type { PropsSecaoDados } from './comum';
import { ConsultaEscala, IconeDado, SeletorDado } from '../Dado';
import { cx, Vazio } from '../ui';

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

export function Atributos({ ficha, editavel, aoDefinirDado }: PropsSecaoDados) {
  if (ficha.atributos.length === 0) {
    return (
      <Vazio icone={<Hexagon className="size-7" />} titulo="Nenhum atributo definido">
        Os atributos vêm do modelo de regras (material Alpha de Ordem Paranormal 2). Aplique um modelo preenchido ou adicione-os em
        <strong> Configurações → Estrutura da ficha</strong>.
      </Vazio>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {ficha.atributos.map((a) => {
          const dado = ficha.dadosAtributos[a.id] ?? null;
          const degrau = dado ? ESCALA_ATRIBUTOS[dado] : null;
          return (
            <div
              key={a.id}
              className={cx('ficha-bloco flex flex-col gap-3 rounded-xl border p-3.5', a.revisar && 'border-alerta/60 ring-1 ring-alerta/30')}
              data-atributo={a.id}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cx(
                    'flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border',
                    dado ? 'border-borda-forte bg-black/30' : 'border-dashed border-borda-forte',
                  )}
                >
                  {dado ? (
                    <IconeDado dado={dado} className="ficha-acento size-9" />
                  ) : (
                    <span className="text-lg text-apagado">—</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-suave">
                    <span className="ficha-acento">{iconeAtributo(a.nome)}</span>
                    {a.sigla} · <span className="truncate normal-case tracking-normal">{a.nome}</span>
                  </p>
                  {degrau && dado ? (
                    <>
                      <p className="mt-0.5 text-lg font-bold leading-tight" data-dado-atributo={dado}>
                        {dado} <span className="font-titulo text-base font-semibold text-papel">· {degrau.nome}</span>
                      </p>
                      <p className="text-xs text-suave">{degrau.descricao}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-apagado">{editavel ? 'Escolha o dado deste atributo.' : 'Dado ainda não escolhido.'}</p>
                  )}
                </div>
              </div>
              {a.revisar && (
                <p className="flex items-start gap-1.5 rounded-md bg-alerta/10 px-2 py-1.5 text-xs text-alerta" data-revisar>
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    Revisar: o valor da ficha antiga ({a.valorAnterior ?? 'sem valor'}) não corresponde a um dado da escala. Escolha o dado para concluir.
                  </span>
                </p>
              )}
              {editavel && (
                <SeletorDado
                  valor={dado}
                  tipo="atributo"
                  rotulo={`Dado de ${a.nome}`}
                  aoEscolher={(d) => aoDefinirDado('atributo', a.id, d)}
                />
              )}
            </div>
          );
        })}
      </div>
      <ConsultaEscala tipo="atributo" />
    </div>
  );
}
