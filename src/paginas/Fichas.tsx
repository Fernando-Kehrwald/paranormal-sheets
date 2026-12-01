import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FilePlus2, ScrollText, Search, UsersRound } from 'lucide-react';
import { useAtor } from '../ganchos/sessao';
import { useImagem, useMeusPersonagens } from '../ganchos/dados';
import { CabecalhoPagina } from '../componentes/Layout';
import { FichaCompleta } from '../componentes/ficha/Ficha';
import { BarraRecurso, Carregando, cx, MensagemErro, Retrato, Vazio } from '../componentes/ui';
import type { Personagem } from '../tipos';

function ItemLista({ p, ativo }: { p: Personagem; ativo: boolean }) {
  const retrato = useImagem(p.retratoVersao ? { tipo: 'retrato', personagemId: p.id } : null, p.retratoVersao);
  return (
    <Link
      to={`/fichas/${p.id}`}
      className={cx(
        'block rounded-xl border p-3 transition-colors',
        ativo ? 'border-sangue-vivo/70 bg-sangue/10' : 'border-borda bg-painel-2/60 hover:border-borda-forte',
      )}
      aria-current={ativo ? 'page' : undefined}
      data-item-ficha={p.id}
    >
      <div className="flex items-center gap-3">
        <Retrato url={retrato} nome={p.nome} tamanho="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{p.nome}</p>
          <p className="truncate text-xs text-suave">
            {[`${p.regras.rotuloNivel} ${p.nivel}`, p.perfil, p.vocacao].filter(Boolean).join(' · ')}
          </p>
          {p.mesaId && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] uppercase tracking-wider text-osso">
              <UsersRound className="size-3" /> Em mesa
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-suave">
        <div>
          <div className="mb-1 flex justify-between">
            <span>PV</span>
            <span className="tabular-nums text-texto">
              {p.pv.atual}/{p.pv.max}
            </span>
          </div>
          <BarraRecurso atual={p.pv.atual} max={p.pv.max} recurso="pv" />
        </div>
        <div>
          <div className="mb-1 flex justify-between">
            <span>PD</span>
            <span className="tabular-nums text-texto">
              {p.pd.atual}/{p.pd.max}
            </span>
          </div>
          <BarraRecurso atual={p.pd.atual} max={p.pd.max} recurso="pd" />
        </div>
      </div>
    </Link>
  );
}

/**
 * Lista de personagens à esquerda e ficha selecionada à direita. No celular,
 * mostra primeiro a lista; ao escolher, a ficha abre em uma coluna.
 */
export function PaginaFichas() {
  const ator = useAtor();
  const { pid } = useParams();
  const navegar = useNavigate();
  const { dados, carregando, erro } = useMeusPersonagens(ator.uid);
  const [busca, setBusca] = useState('');
  const filtradas = useMemo(() => dados.filter((p) => p.nome.toLowerCase().includes(busca.trim().toLowerCase())), [dados, busca]);

  return (
    <div>
      <div className={cx(pid && 'hidden lg:block')}>
      <CabecalhoPagina
        sobretitulo="Arquivo pessoal"
        titulo="Personagens"
        descricao="Suas fichas ficam na sua conta e podem ser vinculadas a uma mesa por vez."
        acoes={
          <Link to="/fichas/nova" className="botao-primario">
            <FilePlus2 className="size-4" /> Criar personagem
          </Link>
        }
      />
      </div>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className={cx('flex flex-col gap-3', pid && 'hidden lg:flex')}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-apagado" />
            <input className="campo pl-9" placeholder="Buscar personagem" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar personagem" />
          </div>
          {erro && <MensagemErro>{erro}</MensagemErro>}
          {carregando ? (
            <Carregando />
          ) : dados.length === 0 ? (
            <Vazio icone={<ScrollText className="size-8" />} titulo="Nenhuma ficha" acao={<Link to="/fichas/nova" className="botao-primario">Criar personagem</Link>}>
              Crie seu primeiro agente para começar.
            </Vazio>
          ) : (
            <div className="flex flex-col gap-2 lg:max-h-[calc(100dvh-220px)] lg:overflow-y-auto lg:pr-1 rolagem-fina">
              {filtradas.map((p) => (
                <ItemLista key={p.id} p={p} ativo={p.id === pid} />
              ))}
              {filtradas.length === 0 && <p className="py-4 text-center text-sm text-suave">Nenhum resultado.</p>}
            </div>
          )}
        </aside>
        <div className={cx('min-w-0', !pid && 'hidden lg:block')}>
          {pid ? (
            <>
              <button className="botao-fantasma mb-3 lg:hidden" onClick={() => navegar('/fichas')}>
                <ArrowLeft className="size-4" /> Todos os personagens
              </button>
              <FichaCompleta key={pid} pid={pid} ator={ator} mesa={null} />
            </>
          ) : (
            <Vazio icone={<ScrollText className="size-8" />} titulo="Selecione um personagem">
              Escolha uma ficha na lista para ver e editar todos os detalhes.
            </Vazio>
          )}
        </div>
      </div>
    </div>
  );
}
