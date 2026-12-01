import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpenText, Home, LogOut, ScrollText, UserRound, UsersRound } from 'lucide-react';
import marca from '../marca.svg';
import { useSessao } from '../ganchos/sessao';
import { usandoEmuladores } from '../firebase';
import { cx, IndicadorConexao } from './ui';

const ITENS = [
  { para: '/', rotulo: 'Início', icone: Home, fim: true },
  { para: '/fichas', rotulo: 'Personagens', icone: ScrollText },
  { para: '/mesas', rotulo: 'Mesas', icone: UsersRound },
  { para: '/modelos', rotulo: 'Modelos de regras', curto: 'Regras', icone: BookOpenText },
  { para: '/perfil', rotulo: 'Perfil', icone: UserRound },
];

export function Layout() {
  const { sair, nome } = useSessao();
  const navegar = useNavigate();
  return (
    <div className="min-h-dvh md:pl-20">
      <IndicadorConexao />
      {/* Barra lateral (computador) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col items-center border-r border-borda bg-[#080a09]/95 py-4 backdrop-blur md:flex">
        <NavLink to="/" className="mb-6" aria-label="Paranormal Sheets — início">
          <img src={marca} alt="" className="size-11 rounded-xl ring-1 ring-borda-forte" />
        </NavLink>
        <nav className="flex flex-1 flex-col items-center gap-2" aria-label="Navegação principal">
          {ITENS.map(({ para, rotulo, icone: Icone, fim }) => (
            <NavLink
              key={para}
              to={para}
              end={fim}
              title={rotulo}
              aria-label={rotulo}
              className={({ isActive }) =>
                cx(
                  'group relative flex size-12 items-center justify-center rounded-xl border transition-colors',
                  isActive
                    ? 'border-sangue-vivo/70 bg-sangue/25 text-white shadow-[0_0_20px_-6px_rgba(179,42,42,0.8)]'
                    : 'border-transparent text-suave hover:border-borda-forte hover:bg-painel-2 hover:text-texto',
                )
              }
            >
              <Icone className="size-5" />
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md border border-borda-forte bg-painel-2 px-2 py-1 text-xs opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {rotulo}
              </span>
            </NavLink>
          ))}
        </nav>
        <button
          className="flex size-12 items-center justify-center rounded-xl border border-borda text-suave hover:border-sangue/60 hover:text-sangue-claro"
          onClick={async () => {
            await sair();
            navegar('/entrar');
          }}
          title={`Sair (${nome})`}
          aria-label="Sair"
        >
          <LogOut className="size-5" />
        </button>
      </aside>

      {/* Conteúdo */}
      <main className="mx-auto w-full max-w-[1500px] px-4 pb-28 pt-4 sm:px-6 md:pb-10 lg:px-8">
        {usandoEmuladores && (
          <p className="mb-3 rounded-md border border-alerta/40 bg-alerta/10 px-3 py-1 text-center text-xs text-alerta">
            Modo de desenvolvimento: conectado aos emuladores locais do Firebase.
          </p>
        )}
        <Outlet />
      </main>

      {/* Navegação inferior (celular) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-borda bg-[#080a09]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Navegação principal"
      >
        {ITENS.map(({ para, rotulo, curto, icone: Icone, fim }) => (
          <NavLink
            key={para}
            to={para}
            end={fim}
            className={({ isActive }) =>
              cx('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-sangue-claro' : 'text-suave')
            }
          >
            <Icone className="size-5" />
            {curto ?? rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Cabeçalho de página no estilo das referências (título serifado + ações). */
export function CabecalhoPagina({
  sobretitulo,
  titulo,
  descricao,
  acoes,
}: {
  sobretitulo?: string;
  titulo: string;
  descricao?: string;
  acoes?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-borda bg-gradient-to-r from-musgo/80 via-painel/80 to-painel/40 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-7">
      <div className="min-w-0">
        {sobretitulo && <p className="rotulo-maquina mb-1">{sobretitulo}</p>}
        <h1 className="font-titulo text-2xl font-semibold tracking-wide text-texto sm:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-1 max-w-3xl text-sm text-suave sm:text-base">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}
