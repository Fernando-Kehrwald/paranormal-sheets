import { Link } from 'react-router-dom';
import { Crown, DoorOpen, FilePlus2, FolderOpen, PlusCircle, ScrollText, UserRound, UsersRound } from 'lucide-react';
import marca from '../marca.svg';
import { useSessao } from '../ganchos/sessao';
import { useImagem, useMeusPersonagens, useMesasComoMestre, useParticipacoes } from '../ganchos/dados';
import { CartaoMesaConteudo, CartaoMesaParticipante } from '../componentes/CartaoMesa';
import { BarraRecurso, Cartao, Carregando, MensagemErro, Retrato, TituloSecao, Vazio } from '../componentes/ui';
import type { Personagem } from '../tipos';

function MiniFicha({ p }: { p: Personagem }) {
  const retrato = useImagem(p.retratoVersao ? { tipo: 'retrato', personagemId: p.id } : null, p.retratoVersao);
  return (
    <Link to={`/fichas/${p.id}`} className="flex items-center gap-3 rounded-xl border border-borda bg-painel-2/70 p-3 hover:border-papel-escuro/50">
      <Retrato url={retrato} nome={p.nome} tamanho="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{p.nome}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <BarraRecurso atual={p.pv.atual} max={p.pv.max} recurso="pv" />
          <BarraRecurso atual={p.pd.atual} max={p.pd.max} recurso="pd" />
        </div>
      </div>
    </Link>
  );
}

export function PaginaInicio() {
  const { usuario, nome } = useSessao();
  const uid = usuario?.uid ?? null;
  const fichas = useMeusPersonagens(uid);
  const mestre = useMesasComoMestre(uid);
  const participacoes = useParticipacoes(uid);

  const acoes = [
    { para: '/fichas/nova', rotulo: 'Criar personagem', desc: 'Abra uma nova ficha', icone: FilePlus2, destaque: true },
    { para: '/fichas', rotulo: 'Minhas fichas', desc: 'Consulte seus agentes', icone: FolderOpen },
    { para: '/mesas/entrar', rotulo: 'Entrar em uma mesa', desc: 'Use o código do mestre', icone: DoorOpen },
    { para: '/mesas/nova', rotulo: 'Criar mesa', desc: 'Conduza uma campanha', icone: Crown },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl border border-borda bg-gradient-to-br from-musgo via-painel to-[#170b0b] px-5 py-8 sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full border border-sangue/20" />
        <div className="pointer-events-none absolute -right-4 -top-4 size-48 rounded-full border border-dashed border-papel-escuro/20" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-4">
            <img src={marca} alt="" className="hidden size-16 rounded-2xl ring-1 ring-borda-forte sm:block" />
            <div>
              <p className="rotulo-maquina">Arquivo de agentes · Ordem Paranormal 2ª Ed. (Alpha)</p>
              <h1 className="font-titulo text-4xl font-bold tracking-wide sm:text-5xl">Paranormal Sheets</h1>
              <p className="mt-2 max-w-xl text-suave">Olá, {nome}. Suas fichas e mesas, sincronizadas em tempo real para a sessão presencial.</p>
            </div>
          </div>
        </div>
        <div className="relative mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {acoes.map(({ para, rotulo, desc, icone: Icone, destaque }) => (
            <Link
              key={para}
              to={para}
              className={
                destaque
                  ? 'group flex flex-col gap-2 rounded-xl border border-sangue-vivo bg-sangue/80 p-4 text-white transition hover:bg-sangue-vivo'
                  : 'group flex flex-col gap-2 rounded-xl border border-borda-forte bg-black/30 p-4 transition hover:border-papel-escuro/60 hover:bg-black/50'
              }
            >
              <Icone className="size-6" />
              <span className="font-titulo text-base font-semibold leading-tight sm:text-lg">{rotulo}</span>
              <span className="text-xs opacity-75">{desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Cartao className="p-5 sm:p-6">
          <TituloSecao
            icone={<UsersRound />}
            acao={
              <div className="flex gap-2">
                <Link to="/mesas/entrar" className="botao-secundario">
                  <DoorOpen className="size-4" /> Entrar
                </Link>
                <Link to="/mesas/nova" className="botao-primario">
                  <PlusCircle className="size-4" /> Criar
                </Link>
              </div>
            }
          >
            Minhas mesas
          </TituloSecao>
          {mestre.erro && <MensagemErro>{mestre.erro}</MensagemErro>}
          {mestre.carregando || participacoes.carregando ? (
            <Carregando />
          ) : mestre.dados.length + participacoes.dados.length === 0 ? (
            <Vazio icone={<UsersRound className="size-8" />} titulo="Você ainda não está em nenhuma mesa">
              Crie uma mesa para conduzir uma campanha ou peça o código de convite ao seu mestre.
            </Vazio>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {mestre.dados.map((m) => (
                <CartaoMesaConteudo key={m.id} mesa={m} papel="mestre" />
              ))}
              {participacoes.dados.map((p) => (
                <CartaoMesaParticipante key={p.mesaId} mesaId={p.mesaId} />
              ))}
            </div>
          )}
        </Cartao>

        <div className="flex flex-col gap-6">
          <Cartao documento className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full border border-borda-forte bg-musgo-claro">
                <UserRound className="size-6 text-papel" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="rotulo">Perfil do agente</p>
                <p className="truncate font-titulo text-lg font-semibold">{nome}</p>
                <p className="truncate text-xs text-suave">{usuario?.email}</p>
              </div>
              <Link to="/perfil" className="botao-secundario">
                Editar
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ['Fichas', fichas.dados.length],
                ['Mestrando', mestre.dados.length],
                ['Jogando', participacoes.dados.length],
              ].map(([r, v]) => (
                <div key={r} className="rounded-lg border border-borda bg-fundo/50 py-2">
                  <p className="font-titulo text-xl font-semibold">{v}</p>
                  <p className="text-[11px] uppercase tracking-wider text-suave">{r}</p>
                </div>
              ))}
            </div>
          </Cartao>

          <Cartao className="p-5">
            <TituloSecao icone={<ScrollText />} acao={<Link to="/fichas" className="text-sm text-suave hover:text-texto">Ver todas</Link>}>
              Personagens
            </TituloSecao>
            {fichas.carregando ? (
              <Carregando />
            ) : fichas.dados.length === 0 ? (
              <Vazio titulo="Nenhuma ficha ainda" acao={<Link to="/fichas/nova" className="botao-primario">Criar personagem</Link>} />
            ) : (
              <div className="flex flex-col gap-2">
                {fichas.dados.slice(0, 5).map((p) => (
                  <MiniFicha key={p.id} p={p} />
                ))}
              </div>
            )}
          </Cartao>
        </div>
      </div>
    </div>
  );
}
