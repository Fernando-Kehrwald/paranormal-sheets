import { Link } from 'react-router-dom';
import { Crown, Loader2, ShieldOff, UsersRound } from 'lucide-react';
import { useImagem, useMesa } from '../ganchos/dados';
import type { Mesa } from '../tipos';
import { cx } from './ui';

export function CartaoMesaConteudo({ mesa, papel }: { mesa: Mesa; papel: 'mestre' | 'jogador' }) {
  const capa = useImagem(mesa.capaVersao ? { tipo: 'capa', mesaId: mesa.id } : null, mesa.capaVersao);
  return (
    <Link
      to={`/mesas/${mesa.id}`}
      className="group relative flex min-h-36 flex-col justify-end overflow-hidden rounded-xl border border-borda bg-painel-2 transition-colors hover:border-papel-escuro/50"
      data-mesa={mesa.id}
    >
      {capa ? (
        <img src={capa} alt="" className="absolute inset-0 size-full object-cover opacity-45 transition-opacity group-hover:opacity-60" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(142,28,28,0.35),transparent_55%),linear-gradient(135deg,#0f1d16,#111513)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="relative p-4">
        <span
          className={cx(
            'etiqueta mb-2 bg-black/50',
            papel === 'mestre' ? 'border-sangue-vivo/70 text-sangue-claro' : 'border-osso/40 text-osso',
          )}
        >
          {papel === 'mestre' ? <Crown className="size-3" /> : <UsersRound className="size-3" />}
          {papel === 'mestre' ? 'Mestre' : 'Jogador'}
        </span>
        <h3 className="font-titulo text-lg font-semibold leading-tight text-white">{mesa.nome}</h3>
        <p className="mt-0.5 text-xs text-suave">
          Mestre: {mesa.mestreNome} · {mesa.totalJogadores}/{mesa.maxJogadores} jogadores
        </p>
      </div>
    </Link>
  );
}

/** Cartão de mesa em que o usuário é jogador (carrega a mesa pelo id). */
export function CartaoMesaParticipante({ mesaId }: { mesaId: string }) {
  const { dados: mesa, carregando, erro } = useMesa(mesaId);
  if (carregando)
    return (
      <div className="flex min-h-36 items-center justify-center rounded-xl border border-borda bg-painel-2 text-suave">
        <Loader2 className="size-4 animate-spin" />
      </div>
    );
  if (!mesa || erro)
    return (
      <div className="flex min-h-36 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-borda-forte p-4 text-center text-sm text-suave">
        <ShieldOff className="size-5" />
        Mesa indisponível
      </div>
    );
  return <CartaoMesaConteudo mesa={mesa} papel="jogador" />;
}
