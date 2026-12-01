import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Copy,
  Crown,
  DoorOpen,
  ExternalLink,
  FilePlus2,
  Flame,
  Heart,
  History,
  Link2,
  Lock,
  LogOut,
  RefreshCw,
  ScrollText,
  Settings2,
  Share2,
  UserMinus,
  UsersRound,
} from 'lucide-react';
import { db } from '../firebase';
import { useAtor } from '../ganchos/sessao';
import { useHistoricoMesa, useImagem, useMembros, useMesa, useMeusPersonagens, usePersonagensVarios } from '../ganchos/dados';
import { novoCodigo, removerJogador, sairDaMesa, vincularPersonagem } from '../dados/mesas';
import { mensagemErro } from '../dados/erros';
import { ControleRecursoCompacto } from '../componentes/ControleRecurso';
import { LinhaHistorico } from '../componentes/ficha/Historico';
import { ConfigMesa } from '../componentes/ConfigMesa';
import { IconeDado, RotuloDado } from '../componentes/Dado';
import { DADOS, periciaTreinada } from '../regras/dados';
import { Carregando, Cartao, Confirmar, cx, MensagemErro, Modal, Retrato, TituloSecao, useAvisos, Vazio } from '../componentes/ui';
import { plural } from '../lib/formato';
import type { Ator, Membro, Mesa, Personagem } from '../tipos';

export function PaginaMesa() {
  const { mesaId = '' } = useParams();
  const ator = useAtor();
  const mesa = useMesa(mesaId);
  const membros = useMembros(mesaId);

  if (mesa.carregando) return <Carregando texto="Abrindo a mesa…" />;
  if (mesa.erro || !mesa.dados)
    return (
      <Vazio
        icone={<Lock className="size-8" />}
        titulo="Mesa indisponível"
        acao={
          <Link to="/mesas/entrar" className="botao-secundario">
            <DoorOpen className="size-4" /> Entrar com código
          </Link>
        }
      >
        Você não participa desta mesa, foi removido dela ou ela foi excluída.
      </Vazio>
    );
  const ehMestre = mesa.dados.mestreId === ator.uid;
  return <PainelMesa mesa={mesa.dados} membros={membros.dados} erroMembros={membros.erro} ehMestre={ehMestre} ator={ator} />;
}

function PainelMesa({ mesa, membros, erroMembros, ehMestre, ator }: { mesa: Mesa; membros: Membro[]; erroMembros: string | null; ehMestre: boolean; ator: Ator }) {
  const ids = useMemo(() => membros.map((m) => m.personagemId).filter((x): x is string => !!x), [membros]);
  const fichas = usePersonagensVarios(ids);
  const historico = useHistoricoMesa(ehMestre ? ids : ids.filter((id) => membros.find((m) => m.personagemId === id)?.uid === ator.uid), mesa.id);
  const capa = useImagem(mesa.capaVersao ? { tipo: 'capa', mesaId: mesa.id } : null, mesa.capaVersao);
  const [configAberta, setConfigAberta] = useState(false);
  const [passo, setPasso] = useState(1);
  const meuVinculo = membros.find((m) => m.uid === ator.uid) ?? null;

  const carregadas = ids.map((id) => fichas[id]).filter((p): p is Personagem => !!p && p !== 'erro');
  const soma = (rec: 'pv' | 'pd') => carregadas.reduce((s, p) => ({ atual: s.atual + p[rec].atual, max: s.max + p[rec].max }), { atual: 0, max: 0 });
  const pv = soma('pv');
  const pd = soma('pd');

  const estatisticas = [
    { rotulo: 'Jogadores', valor: `${mesa.totalJogadores}/${mesa.maxJogadores}`, sub: plural(mesa.maxJogadores - mesa.totalJogadores, 'vaga livre', 'vagas livres'), icone: <UsersRound className="size-4" /> },
    { rotulo: 'Fichas vinculadas', valor: String(ids.length), sub: plural(membros.length - ids.length, 'aguardando', 'aguardando'), icone: <ScrollText className="size-4" /> },
    { rotulo: 'PV do grupo', valor: `${pv.atual}/${pv.max}`, sub: pv.max ? `${Math.round((pv.atual / pv.max) * 100)}% restante` : '—', icone: <Heart className="size-4" /> },
    { rotulo: 'PD do grupo', valor: `${pd.atual}/${pd.max}`, sub: pd.max ? `${Math.round((pd.atual / pd.max) * 100)}% restante` : '—', icone: <Flame className="size-4" /> },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Cabeçalho da campanha */}
      <header className="relative overflow-hidden rounded-2xl border border-borda">
        {capa ? (
          <img src={capa} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,rgba(142,28,28,0.35),transparent_50%),linear-gradient(120deg,#0f1d16,#111513_60%,#170b0b)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/20" />
        <div className="relative flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <span className={cx('etiqueta mb-2 bg-black/40', ehMestre ? 'border-sangue-vivo/70 text-sangue-claro' : 'border-osso/40 text-osso')}>
              {ehMestre ? <Crown className="size-3" /> : <UsersRound className="size-3" />}
              {ehMestre ? 'Painel da mesa — você é o mestre' : 'Você é jogador nesta mesa'}
            </span>
            <h1 className="font-titulo text-3xl font-bold tracking-wide text-white sm:text-4xl" data-nome-mesa>
              {mesa.nome}
            </h1>
            {mesa.descricao && <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm text-[#cfd3cf] sm:text-base">{mesa.descricao}</p>}
            <p className="mt-2 text-sm text-suave">Mestre: {mesa.mestreNome}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ehMestre ? (
              <button className="botao-secundario" onClick={() => setConfigAberta(true)}>
                <Settings2 className="size-4" /> Configurar mesa
              </button>
            ) : (
              <BotaoSair mesa={mesa} ator={ator} />
            )}
          </div>
        </div>
      </header>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {estatisticas.map((e) => (
          <Cartao key={e.rotulo} className="p-4">
            <div className="flex items-center justify-between">
              <p className="rotulo">{e.rotulo}</p>
              <span className="text-suave">{e.icone}</span>
            </div>
            <p className="mt-2 font-titulo text-2xl font-bold tabular-nums sm:text-3xl">{e.valor}</p>
            <p className="text-xs text-apagado">{e.sub}</p>
          </Cartao>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
        <div className="flex flex-col gap-5">
          {!ehMestre && meuVinculo && <MinhaFichaNaMesa mesa={mesa} vinculo={meuVinculo} ator={ator} ficha={meuVinculo.personagemId ? fichas[meuVinculo.personagemId] : undefined} />}

          <Cartao className="p-4 sm:p-6">
            <TituloSecao
              icone={<UsersRound />}
              acao={
                ehMestre && (
                  <div className="flex items-center gap-2 text-sm text-suave">
                    Ajuste por clique
                    <div className="flex rounded-lg border border-borda p-0.5">
                      {[1, 5, 10].map((n) => (
                        <button
                          key={n}
                          onClick={() => setPasso(n)}
                          className={cx('rounded-md px-2.5 py-1 text-sm font-semibold', passo === n ? 'bg-sangue/40 text-white' : 'text-suave hover:text-texto')}
                          aria-pressed={passo === n}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              }
            >
              {ehMestre ? 'Jogadores' : 'Grupo'}
            </TituloSecao>
            {erroMembros && <MensagemErro>{erroMembros}</MensagemErro>}
            {membros.length === 0 ? (
              <Vazio icone={<UsersRound className="size-8" />} titulo="Nenhum jogador ainda">
                {ehMestre ? 'Compartilhe o código de convite para os jogadores entrarem.' : 'Os demais jogadores aparecerão aqui.'}
              </Vazio>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {membros
                  .filter((m) => ehMestre || m.uid !== ator.uid)
                  .map((m) => (
                    <CartaoJogador key={m.uid} membro={m} mesa={mesa} ficha={m.personagemId ? fichas[m.personagemId] : undefined} ehMestre={ehMestre} ator={ator} passo={passo} />
                  ))}
                {!ehMestre && membros.length === 1 && <p className="text-sm text-suave">Você é o único jogador por enquanto.</p>}
              </div>
            )}
          </Cartao>
        </div>

        <div className="flex flex-col gap-5">
          {ehMestre && <CartaoConvite mesa={mesa} ator={ator} />}
          <Cartao className="p-4 sm:p-5">
            <TituloSecao icone={<History />}>{ehMestre ? 'Histórico da sessão' : 'Seu histórico nesta mesa'}</TituloSecao>
            {historico.length === 0 ? (
              <p className="py-6 text-center text-sm text-suave">As alterações de PV e PD aparecerão aqui em tempo real.</p>
            ) : (
              <ul className="max-h-[560px] divide-y divide-borda overflow-y-auto rounded-xl border border-borda bg-painel-2/40 rolagem-fina" data-historico-mesa>
                {historico.slice(0, 80).map((r) => (
                  <LinhaHistorico key={r.id} r={r} mostrarPersonagem />
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      </div>

      {ehMestre && <ConfigMesa aberto={configAberta} aoFechar={() => setConfigAberta(false)} mesa={mesa} ator={ator} />}
    </div>
  );
}

function CartaoConvite({ mesa, ator }: { mesa: Mesa; ator: Ator }) {
  const avisar = useAvisos();
  const [confirmar, setConfirmar] = useState(false);
  const link = `${window.location.origin}${window.location.pathname}#/mesas/entrar?codigo=${mesa.codigo}`;
  const copiar = async (texto: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      avisar(msg, 'sucesso');
    } catch {
      avisar('Não foi possível copiar. Selecione o texto manualmente.', 'erro');
    }
  };
  return (
    <Cartao documento className="p-4 sm:p-5">
      <p className="rotulo-maquina">Código de convite</p>
      <div className="mt-2 flex items-center gap-2">
        <code className="flex-1 select-all rounded-lg border border-dashed border-papel-escuro/50 bg-black/40 px-3 py-2.5 text-center font-maquina text-2xl tracking-[0.3em] text-papel" data-codigo-convite>
          {mesa.codigo}
        </code>
        <button className="botao-secundario size-12 p-0" onClick={() => void copiar(mesa.codigo, 'Código copiado.')} aria-label="Copiar código">
          <Copy className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="botao-secundario flex-1" onClick={() => void copiar(link, 'Link de convite copiado.')}>
          <Link2 className="size-4" /> Copiar link
        </button>
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <button
            className="botao-secundario"
            onClick={() => void navigator.share({ title: mesa.nome, text: `Entre na mesa “${mesa.nome}” no Paranormal Sheets. Código: ${mesa.codigo}`, url: link }).catch(() => {})}
            aria-label="Compartilhar convite"
          >
            <Share2 className="size-4" />
          </button>
        )}
        <button className="botao-fantasma" onClick={() => setConfirmar(true)}>
          <RefreshCw className="size-4" /> Novo código
        </button>
      </div>
      <Confirmar
        aberto={confirmar}
        titulo="Gerar novo código?"
        texto="O código atual deixará de funcionar imediatamente. Quem já entrou continua na mesa."
        rotuloConfirmar="Gerar novo código"
        aoCancelar={() => setConfirmar(false)}
        aoConfirmar={async () => {
          try {
            await novoCodigo(db(), ator, mesa);
            avisar('Novo código gerado.', 'sucesso');
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
          } finally {
            setConfirmar(false);
          }
        }}
      />
    </Cartao>
  );
}

function CartaoJogador({
  membro,
  mesa,
  ficha,
  ehMestre,
  ator,
  passo,
}: {
  membro: Membro;
  mesa: Mesa;
  ficha: Personagem | null | 'erro' | undefined;
  ehMestre: boolean;
  ator: Ator;
  passo: number;
}) {
  const p = ficha && ficha !== 'erro' ? ficha : null;
  const retrato = useImagem(p?.retratoVersao ? { tipo: 'retrato', personagemId: p.id } : null, p?.retratoVersao ?? 0);
  const [remover, setRemover] = useState(false);
  const [consulta, setConsulta] = useState(false);
  const avisar = useAvisos();

  return (
    <article className="surgir rounded-xl border border-borda bg-painel-2/70 p-3.5" data-jogador={membro.uid} data-cartao-personagem={p?.id ?? ''}>
      <div className="flex items-start gap-3">
        <Retrato url={retrato} nome={p?.nome ?? membro.nome} tamanho="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-titulo text-lg font-semibold leading-tight">{p ? p.nome : 'Aguardando ficha'}</p>
          <p className="truncate text-xs text-suave">
            Jogador: <span className="text-texto">{membro.nome}</span>
          </p>
          {p && (
            <p className="truncate text-xs text-suave">
              {[`${p.regras.rotuloNivel} ${p.nivel}`, p.vocacao && `Vocação: ${p.vocacao}`].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        {ehMestre && (
          <button className="botao-fantasma -mr-1 -mt-1 px-2" onClick={() => setRemover(true)} aria-label={`Remover ${membro.nome} da mesa`} title="Remover da mesa">
            <UserMinus className="size-4" />
          </button>
        )}
      </div>
      {ficha === 'erro' && <p className="mt-3 text-sm text-sangue-claro">Não foi possível carregar esta ficha.</p>}
      {membro.personagemId && ficha === undefined && <p className="mt-3 text-sm text-suave">Carregando ficha…</p>}
      {!membro.personagemId && <p className="mt-3 rounded-lg border border-dashed border-borda-forte px-3 py-2 text-sm text-suave">O jogador ainda não vinculou uma ficha.</p>}
      {p && p.atributos.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" data-dados-cartao>
          {p.atributos.map((a) => (
            <span key={a.id} className="etiqueta border-borda-forte bg-black/20 text-suave" title={a.nome}>
              {a.sigla}
              {p.dadosAtributos[a.id] ? (
                <span className="inline-flex items-center gap-0.5 font-semibold text-texto">
                  <IconeDado dado={p.dadosAtributos[a.id]} className="size-3 text-sangue-claro" />
                  {p.dadosAtributos[a.id]}
                </span>
              ) : (
                <span className="text-apagado">—</span>
              )}
            </span>
          ))}
          <span className="etiqueta border-sucesso/40 text-sucesso">
            {plural(p.pericias.filter((s) => periciaTreinada(p.dadosPericias[s.id])).length, 'perícia treinada', 'perícias treinadas')}
          </span>
        </div>
      )}
      {p && (
        <>
          <div className="mt-3 flex flex-col gap-1">
            <ControleRecursoCompacto personagem={p} recurso="pv" ator={ator} somenteLeitura={!ehMestre} passo={passo} />
            <ControleRecursoCompacto personagem={p} recurso="pd" ator={ator} somenteLeitura={!ehMestre} passo={passo} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={`/mesas/${mesa.id}/fichas/${p.id}`} className="botao-secundario flex-1 py-1.5 text-xs">
              <ExternalLink className="size-3.5" /> Abrir ficha
            </Link>
            <button className="botao-secundario flex-1 py-1.5 text-xs" onClick={() => setConsulta(true)}>
              <BookOpen className="size-3.5" /> Atributos e perícias
            </button>
          </div>
        </>
      )}
      {p && <ConsultaRapida aberto={consulta} aoFechar={() => setConsulta(false)} p={p} />}
      <Confirmar
        aberto={remover}
        titulo="Remover jogador?"
        texto={
          <>
            <strong className="text-texto">{membro.nome}</strong> perderá o acesso à mesa imediatamente. A ficha continua na conta do jogador.
          </>
        }
        rotuloConfirmar="Remover"
        perigo
        aoCancelar={() => setRemover(false)}
        aoConfirmar={async () => {
          try {
            await removerJogador(db(), mesa.id, membro);
            avisar(`${membro.nome} foi removido da mesa.`, 'info');
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
          } finally {
            setRemover(false);
          }
        }}
      />
    </article>
  );
}

function ConsultaRapida({ aberto, aoFechar, p }: { aberto: boolean; aoFechar: () => void; p: Personagem }) {
  const siglas = new Map(p.atributos.map((a) => [a.id, a.sigla]));
  const [soTreinadas, setSoTreinadas] = useState(false);
  const posicao = (id: string) => (p.dadosPericias[id] ? DADOS.indexOf(p.dadosPericias[id]) : -1);
  const pericias = [...p.pericias]
    .filter((s) => !soTreinadas || periciaTreinada(p.dadosPericias[s.id]))
    .sort((a, b) => posicao(b.id) - posicao(a.id) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const treinadas = p.pericias.filter((s) => periciaTreinada(p.dadosPericias[s.id])).length;
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={`${p.nome} — atributos e perícias`} largura="max-w-3xl">
      {p.atributos.length === 0 ? (
        <p className="text-sm text-suave">Sem atributos definidos.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {p.atributos.map((a) => (
            <div key={a.id} className="rounded-lg border border-borda bg-fundo/50 p-2.5" data-consulta-atributo={a.id}>
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-suave">
                {a.sigla} · <span className="normal-case tracking-normal">{a.nome}</span>
              </p>
              <div className="mt-1">
                <RotuloDado dado={p.dadosAtributos[a.id]} tipo="atributo" />
              </div>
              {a.revisar && <p className="mt-1 text-[11px] text-alerta">Revisar (antes: {a.valorAnterior})</p>}
            </div>
          ))}
        </div>
      )}
      <div className="mb-2 mt-5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-titulo text-lg font-semibold">
          Perícias <span className="font-sans text-sm font-normal text-suave">({plural(treinadas, 'treinada', 'treinadas')})</span>
        </h3>
        <label className="flex items-center gap-2 text-sm text-suave">
          <input type="checkbox" className="size-4 accent-[#b32a2a]" checked={soTreinadas} onChange={(e) => setSoTreinadas(e.target.checked)} />
          Somente treinadas
        </label>
      </div>
      {p.pericias.length === 0 ? (
        <p className="text-sm text-suave">Sem perícias definidas.</p>
      ) : (
        <ul className="grid gap-x-5 sm:grid-cols-2">
          {pericias.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-borda py-1.5 text-sm" data-consulta-pericia={s.id}>
              <span>
                {s.nome} <span className="text-xs text-apagado">({siglas.get(s.atributoId) ?? '—'})</span>
              </span>
              <RotuloDado dado={p.dadosPericias[s.id]} tipo="pericia" />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function MinhaFichaNaMesa({ mesa, vinculo, ator, ficha }: { mesa: Mesa; vinculo: Membro; ator: Ator; ficha: Personagem | null | 'erro' | undefined }) {
  const minhas = useMeusPersonagens(ator.uid);
  const [escolha, setEscolha] = useState('');
  const [trocando, setTrocando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const avisar = useAvisos();
  const p = ficha && ficha !== 'erro' ? ficha : null;
  const retrato = useImagem(p?.retratoVersao ? { tipo: 'retrato', personagemId: p.id } : null, p?.retratoVersao ?? 0);

  const vincular = async (pid: string | null) => {
    setOcupado(true);
    try {
      await vincularPersonagem(db(), ator, mesa.id, pid);
      avisar(pid ? 'Ficha vinculada à mesa.' : 'Ficha desvinculada.', 'sucesso');
      setTrocando(false);
      setEscolha('');
    } catch (e) {
      avisar(mensagemErro(e), 'erro');
    } finally {
      setOcupado(false);
    }
  };

  const seletor = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <select className="campo min-w-56 flex-1" value={escolha} onChange={(e) => setEscolha(e.target.value)} aria-label="Escolher ficha existente">
          <option value="">Escolha uma das suas fichas…</option>
          {minhas.dados
            .filter((f) => f.id !== vinculo.personagemId)
            .map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
                {f.mesaId && f.mesaId !== mesa.id ? ' (está em outra mesa — será movida)' : ''}
              </option>
            ))}
        </select>
        <button className="botao-primario" disabled={!escolha || ocupado} onClick={() => void vincular(escolha)}>
          <Link2 className="size-4" /> Vincular ficha
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-suave">
        ou
        <Link to={`/fichas/nova?mesa=${mesa.id}`} className="botao-secundario">
          <FilePlus2 className="size-4" /> Criar nova ficha para esta campanha
        </Link>
        {trocando && (
          <button className="botao-fantasma" onClick={() => setTrocando(false)}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Cartao documento className="p-4 sm:p-6" >
      <TituloSecao icone={<ScrollText />}>Sua ficha nesta mesa</TituloSecao>
      {!vinculo.personagemId || trocando ? (
        seletor
      ) : !p ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row" data-minha-ficha={p.id}>
          <div className="flex items-center gap-3 sm:w-64 sm:flex-col sm:items-start">
            <Retrato url={retrato} nome={p.nome} tamanho="lg" />
            <div className="min-w-0">
              <p className="truncate font-titulo text-xl font-semibold">{p.nome}</p>
              <p className="text-xs text-suave">{[`${p.regras.rotuloNivel} ${p.nivel}`, p.vocacao].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <ControleRecursoCompacto personagem={p} recurso="pv" ator={ator} />
            <ControleRecursoCompacto personagem={p} recurso="pd" ator={ator} />
            <div className="mt-2 flex flex-wrap gap-2">
              <Link to={`/mesas/${mesa.id}/fichas/${p.id}`} className="botao-primario">
                <ExternalLink className="size-4" /> Abrir ficha completa
              </Link>
              <button className="botao-secundario" onClick={() => setTrocando(true)}>
                Trocar ficha
              </button>
              <button className="botao-fantasma" disabled={ocupado} onClick={() => void vincular(null)}>
                Desvincular
              </button>
            </div>
          </div>
        </div>
      )}
    </Cartao>
  );
}

function BotaoSair({ mesa, ator }: { mesa: Mesa; ator: Ator }) {
  const [aberto, setAberto] = useState(false);
  const navegar = useNavigate();
  const avisar = useAvisos();
  return (
    <>
      <button className="botao-secundario" onClick={() => setAberto(true)}>
        <LogOut className="size-4" /> Sair da mesa
      </button>
      <Confirmar
        aberto={aberto}
        titulo="Sair da mesa?"
        texto="Você deixará de ver a campanha e liberará sua vaga. Sua ficha continua na sua conta."
        rotuloConfirmar="Sair"
        perigo
        aoCancelar={() => setAberto(false)}
        aoConfirmar={async () => {
          try {
            await sairDaMesa(db(), ator, mesa.id);
            avisar('Você saiu da mesa.', 'info');
            navegar('/mesas');
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
            setAberto(false);
          }
        }}
      />
    </>
  );
}
