import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Camera,
  Check,
  CloudUpload,
  Crown,
  Hexagon,
  History,
  IdCard,
  Loader2,
  Lock,
  Minus,
  NotebookPen,
  Plus,
  Save,
  Settings2,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { db } from '../../firebase';
import { definirDado, definirMaximo, migrarFicha, salvarCampos } from '../../dados/personagens';
import type { Dado } from '../../regras/dados';
import { IconeDado } from '../Dado';
import { mensagemErro } from '../../dados/erros';
import { useImagem, usePersonagem } from '../../ganchos/dados';
import { useRascunhoFicha, type EstadoSalvamento } from '../../ganchos/rascunho';
import { formatarHora } from '../../lib/formato';
import type { Ator, Mesa, RecursoId } from '../../tipos';
import { NOMES_RECURSO } from '../../tipos';
import { ControleRecurso } from '../ControleRecurso';
import { SeletorImagem } from '../SeletorImagem';
import { Campo, Carregando, cx, Modal, Retrato, useAvisos, Vazio } from '../ui';
import { Atributos } from './Atributos';
import { Pericias } from './Pericias';
import { Habilidades } from './Habilidades';
import { Equipamentos } from './Equipamentos';
import { HistoricoFicha } from './Historico';
import { Configuracoes } from './Configuracoes';
import { limitar } from './comum';

type Aba = 'visao' | 'habilidades' | 'equipamentos' | 'historia' | 'historico' | 'configuracoes';

const ABAS: { id: Aba; rotulo: string; icone: typeof IdCard }[] = [
  { id: 'visao', rotulo: 'Visão geral', icone: IdCard },
  { id: 'habilidades', rotulo: 'Habilidades', icone: Sparkles },
  { id: 'equipamentos', rotulo: 'Equipamentos', icone: Backpack },
  { id: 'historia', rotulo: 'História e notas', icone: NotebookPen },
  { id: 'historico', rotulo: 'Histórico', icone: History },
  { id: 'configuracoes', rotulo: 'Configurações', icone: Settings2 },
];

function IndicadorSalvamento({ estado, salvoEm, erro }: { estado: EstadoSalvamento; salvoEm: Date | null; erro: string | null }) {
  const conf = {
    salvo: { icone: <Check className="size-3.5" />, texto: salvoEm ? `Salvo às ${formatarHora(salvoEm)}` : 'Tudo salvo', cor: 'text-sucesso' },
    editando: { icone: <CloudUpload className="size-3.5" />, texto: 'Alterações pendentes', cor: 'text-alerta' },
    salvando: { icone: <Loader2 className="size-3.5 animate-spin" />, texto: 'Salvando…', cor: 'text-alerta' },
    erro: { icone: <AlertTriangle className="size-3.5" />, texto: erro ?? 'Erro ao salvar', cor: 'text-sangue-claro' },
  }[estado];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-xs font-medium', conf.cor)} role="status" data-estado-salvamento={estado}>
      {conf.icone}
      {conf.texto}
    </span>
  );
}

/**
 * Ficha completa, usada pelo jogador (titular), pelo mestre da mesa e — em
 * modo somente leitura — pelos demais participantes da mesa.
 */
export function FichaCompleta({ pid, ator, mesa }: { pid: string; ator: Ator; mesa: Mesa | null }) {
  const { dados: servidor, carregando, erro, pendente } = usePersonagem(pid);
  const { ficha, alterar, salvarAgora, estado, erro: erroSalvar, salvoEm, temAlteracoes } = useRascunhoFicha(servidor);
  const [aba, setAba] = useState<Aba>('visao');
  const [editandoMax, setEditandoMax] = useState<RecursoId | null>(null);
  const retrato = useImagem(ficha?.retratoVersao ? { tipo: 'retrato', personagemId: pid } : null, ficha?.retratoVersao ?? 0);
  const avisar = useAvisos();

  // Fichas antigas: converte para a escala de dados assim que alguém com
  // permissão de edição abre a ficha (uma vez por sessão).
  const podeEditarServidor = !!servidor && (servidor.donoId === ator.uid || (!!mesa && mesa.mestreId === ator.uid && servidor.mesaId === mesa.id));
  const migrada = useRef<string | null>(null);
  useEffect(() => {
    if (!servidor?.precisaMigrar || !podeEditarServidor || migrada.current === servidor.id) return;
    migrada.current = servidor.id;
    const pendentes = [...servidor.atributos, ...servidor.pericias].filter((x) => x.revisar).length;
    migrarFicha(db(), servidor)
      .then(() =>
        avisar(
          pendentes
            ? `Ficha convertida para a escala de dados. ${pendentes} campo(s) sem correspondência foram marcados para revisão.`
            : 'Ficha convertida para a escala de dados.',
          pendentes ? 'info' : 'sucesso',
        ),
      )
      .catch((e) => avisar(mensagemErro(e), 'erro'));
  }, [servidor, podeEditarServidor, avisar]);

  if (carregando) return <Carregando texto="Abrindo a ficha…" />;
  if (erro)
    return (
      <Vazio icone={<Lock className="size-8" />} titulo="Acesso negado">
        {erro} Apenas o titular, o mestre da mesa vinculada e os participantes dessa mesa podem ver esta ficha.
      </Vazio>
    );
  if (!ficha) return <Vazio titulo="Ficha não encontrada">Ela pode ter sido excluída pelo titular.</Vazio>;

  const ehDono = ficha.donoId === ator.uid;
  const ehMestre = !!mesa && mesa.mestreId === ator.uid && ficha.mesaId === mesa.id;
  const editavel = ehDono || ehMestre;
  const r = ficha.regras;

  const abas = ABAS.filter((a) => a.id !== 'configuracoes' || editavel);
  const paraRevisar = [...ficha.atributos, ...ficha.pericias].filter((x) => x.revisar).length;

  /** Dado escolhido: grava na hora e, se o campo estava em revisão, conclui a revisão. */
  const aoDefinirDado = (tipo: 'atributo' | 'pericia', id: string, dado: Dado) => {
    const semRevisao = <T extends { id: string; valorAnterior?: string; revisar?: boolean }>(x: T): T => {
      if (x.id !== id || !x.revisar) return x;
      const { valorAnterior: _v, revisar: _r, ...resto } = x;
      void _v;
      void _r;
      return resto as T;
    };
    if (tipo === 'atributo' && ficha.atributos.some((a) => a.id === id && a.revisar)) alterar({ atributos: ficha.atributos.map(semRevisao) });
    if (tipo === 'pericia' && ficha.pericias.some((p) => p.id === id && p.revisar)) alterar({ pericias: ficha.pericias.map(semRevisao) });
    definirDado(db(), ficha.id, tipo, id, dado).catch((e) => avisar(mensagemErro(e), 'erro'));
  };

  return (
    <div className={cx('flex flex-col gap-5', `ficha-${ficha.estilo}`)} data-ficha={ficha.id}>
      {/* Barra de ferramentas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borda bg-painel/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {ehMestre && (
            <span className="etiqueta border-sangue-vivo/60 text-sangue-claro">
              <Crown className="size-3" /> Controles do mestre
            </span>
          )}
          {!editavel && (
            <span className="etiqueta border-borda-forte text-suave">
              <Lock className="size-3" /> Somente leitura
            </span>
          )}
          <span className="text-suave">
            Jogador: <strong className="text-texto">{ficha.donoNome || '—'}</strong>
          </span>
          {ficha.mesaId && mesa?.id !== ficha.mesaId && (
            <Link to={`/mesas/${ficha.mesaId}`} className="etiqueta border-osso/30 text-osso hover:border-osso/60">
              <UsersRound className="size-3" /> Ver mesa
            </Link>
          )}
          {pendente && <span className="text-xs text-alerta">Sincronizando…</span>}
        </div>
        {editavel && (
          <div className="flex items-center gap-3">
            <IndicadorSalvamento estado={estado} salvoEm={salvoEm} erro={erroSalvar} />
            <button type="button" className="botao-secundario" onClick={() => void salvarAgora()} disabled={!temAlteracoes || estado === 'salvando'}>
              <Save className="size-4" /> Salvar
            </button>
          </div>
        )}
      </div>

      {/* Cabeçalho: identificação + PV/PD */}
      <section className="ficha-cabecalho cartao cartao-documento @container grid gap-5 p-4 sm:p-6 @5xl:grid-cols-[1fr_minmax(0,600px)]">
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-2">
            <Retrato url={retrato} nome={ficha.nome} tamanho="xl" />
            {editavel && (
              <SeletorImagem
                alvo={{ tipo: 'retrato', personagemId: ficha.id }}
                temImagem={ficha.retratoVersao > 0}
                rotulo="Retrato"
                icone={<Camera className="size-4" />}
                className="botao-secundario px-2.5 py-1.5 text-xs"
                rotuloCompacto
                aoTrocar={(versao) => salvarCampos(db(), ficha.id, { retratoVersao: versao })}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="rotulo-maquina ficha-acento">Ficha do agente</p>
            <h1 className="mt-1 font-titulo text-xl leading-tight font-bold text-[var(--ficha-titulo)] [overflow-wrap:break-word] sm:text-3xl @3xl:text-4xl" data-nome-personagem>
              {ficha.nome || 'Sem nome'}
            </h1>
            {ficha.apelido && <p className="mt-0.5 font-maquina text-sm text-papel-escuro">“{ficha.apelido}”</p>}
            <p className="mt-2 text-sm text-suave">
              {[`${r.rotuloNivel} ${ficha.nivel}`, ficha.perfil, ficha.vocacao].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
              {ficha.atributos.slice(0, 6).map((a) => (
                <div key={a.id} className="ficha-bloco min-w-16 rounded-lg border px-3 py-1.5 text-center" title={a.nome}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-suave">{a.sigla}</p>
                  {ficha.dadosAtributos[a.id] ? (
                    <p className="flex items-center justify-center gap-1 text-base font-bold">
                      <IconeDado dado={ficha.dadosAtributos[a.id]} className="ficha-acento size-4" />
                      {ficha.dadosAtributos[a.id]}
                    </p>
                  ) : (
                    <p className="font-titulo text-lg text-apagado">—</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid gap-3 @lg:grid-cols-2">
          {(['pv', 'pd'] as const).map((rec) => (
            <ControleRecurso
              key={rec}
              personagem={ficha}
              recurso={rec}
              ator={ator}
              somenteLeitura={!editavel}
              aoEditarMaximo={editavel ? () => setEditandoMax(rec) : undefined}
            />
          ))}
        </div>
      </section>

      {/* Abas */}
      <nav className="-mx-4 overflow-x-auto px-4 rolagem-fina sm:mx-0 sm:px-0" aria-label="Seções da ficha">
        <div className="flex w-max gap-1.5 sm:w-auto sm:flex-wrap" role="tablist">
          {abas.map(({ id, rotulo, icone: Icone }) => (
            <button
              key={id}
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={cx(
                'inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors',
                aba === id ? 'border-sangue-vivo/70 bg-sangue/20 text-white' : 'border-borda bg-painel/60 text-suave hover:text-texto',
              )}
            >
              <Icone className="size-4" />
              {rotulo}
            </button>
          ))}
        </div>
      </nav>

      <div className="cartao p-4 sm:p-6" role="tabpanel">
        {aba === 'visao' && (
          <div className="flex flex-col gap-7">
            {paraRevisar > 0 && (
              <p className="flex items-start gap-2 rounded-lg border border-alerta/50 bg-alerta/10 px-3 py-2 text-sm text-alerta" role="status" data-aviso-revisao>
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {paraRevisar} campo(s) desta ficha vieram do formato antigo sem correspondência na escala de dados. O valor anterior foi preservado; escolha o
                  dado de cada um para concluir a revisão.
                </span>
              </p>
            )}
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-titulo text-xl font-semibold">
                <IdCard className="ficha-acento size-5" /> Identificação
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
                <Campo rotulo="Nome do personagem" className="xl:col-span-2">
                  {(id) => (
                    <input id={id} className="campo" value={ficha.nome} disabled={!editavel} maxLength={120} onChange={(e) => alterar({ nome: e.target.value })} />
                  )}
                </Campo>
                <Campo rotulo="Apelido (opcional)">
                  {(id) => (
                    <input id={id} className="campo" value={ficha.apelido} disabled={!editavel} maxLength={120} onChange={(e) => alterar({ apelido: e.target.value })} />
                  )}
                </Campo>
                <Campo rotulo={r.rotuloPerfil}>
                  {(id) => (
                    <>
                      <input
                        id={id}
                        className="campo"
                        list={`perfis-${ficha.id}`}
                        value={ficha.perfil}
                        disabled={!editavel}
                        maxLength={120}
                        onChange={(e) => alterar({ perfil: e.target.value })}
                      />
                      <datalist id={`perfis-${ficha.id}`}>
                        {r.perfis.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                    </>
                  )}
                </Campo>
                <Campo rotulo="Vocação">
                  {(id) => (
                    <>
                      <input
                        id={id}
                        className="campo"
                        list={`vocacoes-${ficha.id}`}
                        value={ficha.vocacao}
                        disabled={!editavel}
                        maxLength={120}
                        onChange={(e) => alterar({ vocacao: e.target.value })}
                      />
                      <datalist id={`vocacoes-${ficha.id}`}>
                        {r.vocacoes.map((v) => (
                          <option key={v} value={v} />
                        ))}
                      </datalist>
                    </>
                  )}
                </Campo>
                <Campo rotulo={r.rotuloNivel}>
                  {(id) => (
                    <div className="flex gap-1.5">
                      {editavel && (
                        <button
                          type="button"
                          className="botao-secundario px-2.5"
                          onClick={() => alterar({ nivel: limitar(ficha.nivel - 1, r.nivelMin ?? 0, r.nivelMax) })}
                          aria-label={`Diminuir ${r.rotuloNivel}`}
                        >
                          <Minus className="size-4" />
                        </button>
                      )}
                      <input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        className="campo text-center"
                        value={ficha.nivel}
                        disabled={!editavel}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!Number.isNaN(v)) alterar({ nivel: limitar(v, r.nivelMin ?? 0, r.nivelMax ?? 999) });
                        }}
                      />
                      {editavel && (
                        <button
                          type="button"
                          className="botao-secundario px-2.5"
                          onClick={() => alterar({ nivel: limitar(ficha.nivel + 1, r.nivelMin ?? 0, r.nivelMax ?? 999) })}
                          aria-label={`Aumentar ${r.rotuloNivel}`}
                        >
                          <Plus className="size-4" />
                        </button>
                      )}
                    </div>
                  )}
                </Campo>
              </div>
            </section>
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-titulo text-xl font-semibold">
                <Hexagon className="ficha-acento size-5" /> Atributos
              </h2>
              <Atributos ficha={ficha} alterar={alterar} editavel={editavel} aoDefinirDado={aoDefinirDado} />
            </section>
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-titulo text-xl font-semibold">
                <BookOpen className="ficha-acento size-5" /> Perícias
              </h2>
              <Pericias ficha={ficha} alterar={alterar} editavel={editavel} aoDefinirDado={aoDefinirDado} />
            </section>
          </div>
        )}
        {aba === 'habilidades' && <Habilidades ficha={ficha} alterar={alterar} editavel={editavel} />}
        {aba === 'equipamentos' && <Equipamentos ficha={ficha} alterar={alterar} editavel={editavel} />}
        {aba === 'historia' && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Campo rotulo="Descrição e história do personagem">
              {(id) => (
                <textarea
                  id={id}
                  className="campo min-h-80 leading-relaxed"
                  value={ficha.historia}
                  disabled={!editavel}
                  onChange={(e) => alterar({ historia: e.target.value })}
                  placeholder="Aparência, origem, motivações, segredos…"
                />
              )}
            </Campo>
            <Campo rotulo="Observações">
              {(id) => (
                <textarea
                  id={id}
                  className="campo min-h-80 leading-relaxed"
                  value={ficha.observacoes}
                  disabled={!editavel}
                  onChange={(e) => alterar({ observacoes: e.target.value })}
                  placeholder="Anotações de sessão, pistas, contatos…"
                />
              )}
            </Campo>
          </div>
        )}
        {aba === 'historico' && <HistoricoFicha pid={ficha.id} />}
        {aba === 'configuracoes' && editavel && <Configuracoes ficha={ficha} alterar={alterar} editavel={editavel} ator={ator} mesa={mesa} />}
      </div>

      <ModalMaximo
        recurso={editandoMax}
        atual={editandoMax ? ficha[editandoMax].max : 0}
        aoFechar={() => setEditandoMax(null)}
        aoSalvar={async (valor) => {
          if (!editandoMax) return;
          try {
            await definirMaximo(db(), ator, ficha.id, editandoMax, valor);
            avisar(`${NOMES_RECURSO[editandoMax].sigla} máximo atualizado.`, 'sucesso');
            setEditandoMax(null);
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
          }
        }}
      />
    </div>
  );
}

function ModalMaximo({
  recurso,
  atual,
  aoFechar,
  aoSalvar,
}: {
  recurso: RecursoId | null;
  atual: number;
  aoFechar: () => void;
  aoSalvar: (v: number) => Promise<void>;
}) {
  const [valor, setValor] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const nome = recurso ? NOMES_RECURSO[recurso] : null;
  return (
    <Modal aberto={recurso !== null} aoFechar={aoFechar} titulo={nome ? `${nome.sigla} máximo` : ''} largura="max-w-sm">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const v = parseInt(valor || String(atual), 10);
          if (Number.isNaN(v)) return;
          setOcupado(true);
          await aoSalvar(v);
          setOcupado(false);
          setValor('');
        }}
        className="flex flex-col gap-4"
      >
        <p className="text-sm text-suave">
          Altere o máximo somente quando as regras indicarem (por exemplo, ao subir de nível). Se o valor atual ficar acima do novo máximo, ele será reduzido e
          a mudança entrará no histórico.
        </p>
        <Campo rotulo={`Novo máximo de ${nome?.nome ?? ''}`}>
          {(id) => (
            <input id={id} type="number" inputMode="numeric" min={0} max={9999} className="campo text-lg" placeholder={String(atual)} value={valor} onChange={(e) => setValor(e.target.value)} />
          )}
        </Campo>
        <div className="flex justify-end gap-2">
          <button type="button" className="botao-secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={ocupado}>
            {ocupado && <Loader2 className="size-4 animate-spin" />}
            Salvar máximo
          </button>
        </div>
      </form>
    </Modal>
  );
}

