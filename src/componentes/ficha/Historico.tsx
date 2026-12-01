import { ArrowRight, History } from 'lucide-react';
import { useHistorico } from '../../ganchos/dados';
import { comSinal, formatarDataHora } from '../../lib/formato';
import type { RegistroHistorico } from '../../tipos';
import { NOMES_RECURSO } from '../../tipos';
import { Carregando, cx, MensagemErro, Vazio } from '../ui';
import { IconeRecurso } from '../ControleRecurso';

export function LinhaHistorico({ r, mostrarPersonagem }: { r: RegistroHistorico; mostrarPersonagem?: boolean }) {
  const dano = r.delta < 0;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm" data-registro={r.id}>
      <span
        className={cx(
          'flex size-8 shrink-0 items-center justify-center rounded-lg border',
          r.recurso === 'pv' ? 'border-sangue/50 bg-sangue/10 text-sangue-claro' : 'border-osso/30 bg-osso/5 text-osso',
        )}
      >
        <IconeRecurso recurso={r.recurso} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-semibold">
          {mostrarPersonagem && <>{r.personagemNome} · </>}
          {NOMES_RECURSO[r.recurso].sigla}{' '}
          <span className="tabular-nums text-suave">
            {r.anterior} <ArrowRight className="inline size-3" /> {r.novo}
          </span>
        </span>
        <span className="block text-xs text-apagado">
          por {r.autorNome} ({r.papel === 'mestre' ? 'mestre' : 'jogador'}) · {formatarDataHora(r.criadoEm)}
        </span>
      </span>
      <span className={cx('etiqueta tabular-nums', dano ? 'border-sangue/60 text-sangue-claro' : 'border-sucesso/50 text-sucesso')}>{comSinal(r.delta)}</span>
    </li>
  );
}

export function HistoricoFicha({ pid }: { pid: string }) {
  const { dados, carregando, erro } = useHistorico(pid, 100);
  if (carregando) return <Carregando />;
  if (erro) return <MensagemErro>{erro}</MensagemErro>;
  if (dados.length === 0)
    return (
      <Vazio icone={<History className="size-7" />} titulo="Sem alterações registradas">
        Cada mudança de PV ou PD fica registrada aqui com o autor, os valores e o horário.
      </Vazio>
    );
  return (
    <ul className="divide-y divide-borda overflow-hidden rounded-xl border border-borda bg-painel-2/40">
      {dados.map((r) => (
        <LinhaHistorico key={r.id} r={r} />
      ))}
    </ul>
  );
}
