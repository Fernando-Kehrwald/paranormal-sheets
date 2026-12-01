import { useEffect, useRef, useState } from 'react';
import { BookOpenText, Copy, Download, FileJson, Loader2, Plus, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { db } from '../firebase';
import { useAtor } from '../ganchos/sessao';
import { useModelos } from '../ganchos/dados';
import { excluirModelo, salvarModelo } from '../dados/usuarios';
import { mensagemErro } from '../dados/erros';
import { MODELO_PADRAO } from '../regras/padrao';
import { modeloPreenchido, modeloVazio, normalizarModelo, novoId, slug, type ModeloRegras } from '../regras/modelo';
import { CabecalhoPagina } from '../componentes/Layout';
import { Campo, Cartao, Carregando, Confirmar, cx, Modal, useAvisos, Vazio } from '../componentes/ui';

const linhas = (t: string) =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export function PaginaModelos() {
  const ator = useAtor();
  const { dados, carregando } = useModelos(ator.uid);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<ModeloRegras | null>(null);
  const [alterado, setAlterado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const [importar, setImportar] = useState(false);
  const avisar = useAvisos();

  useEffect(() => {
    if (selecionado === null) return;
    if (alterado) return;
    const m = dados.find((d) => d.id === selecionado);
    if (m) setRascunho(m);
  }, [dados, selecionado, alterado]);

  const abrir = (m: ModeloRegras) => {
    setSelecionado(m.id);
    setRascunho(m);
    setAlterado(false);
  };
  const mudar = (p: Partial<ModeloRegras>) => {
    setRascunho((r) => (r ? { ...r, ...p } : r));
    setAlterado(true);
  };

  async function salvar(m: ModeloRegras) {
    setOcupado(true);
    try {
      const id = await salvarModelo(db(), ator.uid, m);
      setSelecionado(id);
      setRascunho({ ...m, id });
      setAlterado(false);
      avisar('Modelo salvo.', 'sucesso');
    } catch (e) {
      avisar(mensagemErro(e), 'erro');
    } finally {
      setOcupado(false);
    }
  }

  const exportar = (m: ModeloRegras) => {
    const blob = new Blob([JSON.stringify({ ...m, id: undefined }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slug(m.nome) || 'modelo'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <CabecalhoPagina
        sobretitulo="Configuração do sistema"
        titulo="Modelos de regras"
        descricao="Atributos, perícias, graduações, perfis e vocações usados nas fichas. Preencha com o material ALPHA de Ordem Paranormal 2ª Edição — o site não inventa regras."
        acoes={
          <>
            <button className="botao-secundario" onClick={() => setImportar(true)}>
              <Upload className="size-4" /> Importar JSON
            </button>
            <button className="botao-primario" onClick={() => void salvar({ ...modeloVazio('Meu modelo'), id: '' })}>
              <Plus className="size-4" /> Novo modelo
            </button>
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="flex flex-col gap-2">
          <div className="rounded-xl border border-borda bg-painel-2/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{MODELO_PADRAO.nome}</p>
                <p className="text-xs text-suave">Publicado com o site · {modeloPreenchido(MODELO_PADRAO) ? 'preenchido' : 'vazio'}</p>
              </div>
              <button
                className="botao-secundario py-1.5 text-xs"
                onClick={() => void salvar({ ...MODELO_PADRAO, id: '', nome: `${MODELO_PADRAO.nome} (minha cópia)` })}
                title="Criar uma cópia editável"
              >
                <Copy className="size-3.5" /> Copiar
              </button>
            </div>
          </div>
          {carregando ? (
            <Carregando />
          ) : dados.length === 0 ? (
            <p className="px-1 py-3 text-sm text-suave">Você ainda não tem modelos próprios.</p>
          ) : (
            dados.map((m) => (
              <button
                key={m.id}
                onClick={() => abrir(m)}
                className={cx(
                  'rounded-xl border p-3 text-left transition-colors',
                  selecionado === m.id ? 'border-sangue-vivo/70 bg-sangue/10' : 'border-borda bg-painel-2/60 hover:border-borda-forte',
                )}
              >
                <p className="truncate font-semibold">{m.nome}</p>
                <p className="flex items-center gap-1 text-xs text-suave">
                  {m.confirmado && <ShieldCheck className="size-3.5 text-sucesso" />}
                  {m.atributos.length} atributos · {m.pericias.length} perícias
                </p>
              </button>
            ))
          )}
        </aside>

        <div className="min-w-0">
          {!rascunho ? (
            <Vazio icone={<BookOpenText className="size-8" />} titulo="Selecione ou crie um modelo">
              Um modelo é aplicado às fichas na criação ou em Configurações da ficha. O mestre pode escolher o modelo da mesa para orientar os jogadores.
            </Vazio>
          ) : (
            <EditorModelo
              m={rascunho}
              mudar={mudar}
              alterado={alterado}
              ocupado={ocupado}
              aoSalvar={() => void salvar(rascunho)}
              aoExportar={() => exportar(rascunho)}
              aoExcluir={() => setExcluir(true)}
            />
          )}
        </div>
      </div>

      <Confirmar
        aberto={excluir}
        titulo="Excluir modelo?"
        texto="Fichas que já usaram este modelo não são alteradas."
        rotuloConfirmar="Excluir"
        perigo
        aoCancelar={() => setExcluir(false)}
        aoConfirmar={async () => {
          if (rascunho?.id) await excluirModelo(db(), ator.uid, rascunho.id).catch((e) => avisar(mensagemErro(e), 'erro'));
          setRascunho(null);
          setSelecionado(null);
          setExcluir(false);
        }}
      />
      <ImportarModelo
        aberto={importar}
        aoFechar={() => setImportar(false)}
        aoImportar={async (m) => {
          await salvar({ ...m, id: '' });
          setImportar(false);
        }}
      />
    </div>
  );
}

function EditorModelo({
  m,
  mudar,
  alterado,
  ocupado,
  aoSalvar,
  aoExportar,
  aoExcluir,
}: {
  m: ModeloRegras;
  mudar: (p: Partial<ModeloRegras>) => void;
  alterado: boolean;
  ocupado: boolean;
  aoSalvar: () => void;
  aoExportar: () => void;
  aoExcluir: () => void;
}) {
  const [lote, setLote] = useState('');
  const numOuNulo = (v: string) => (v === '' ? null : parseInt(v, 10));

  const importarPericias = () => {
    const siglaParaId = new Map(m.atributos.map((a) => [a.sigla.toUpperCase(), a.id]));
    const novas = linhas(lote).map((l) => {
      const [nome, sigla = ''] = l.split(/[;\t|]/).map((x) => x.trim());
      return { id: slug(nome) + '-' + novoId().slice(0, 4), nome, atributoId: siglaParaId.get(sigla.toUpperCase()) ?? '' };
    });
    mudar({ pericias: [...m.pericias, ...novas] });
    setLote('');
  };

  return (
    <Cartao documento className="flex flex-col gap-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-titulo text-2xl font-semibold">{m.nome || 'Modelo sem nome'}</h2>
        <div className="flex flex-wrap gap-2">
          <button className="botao-fantasma" onClick={aoExportar}>
            <Download className="size-4" /> Exportar JSON
          </button>
          <button className="botao-fantasma hover:text-sangue-claro" onClick={aoExcluir}>
            <Trash2 className="size-4" />
          </button>
          <button className="botao-primario" onClick={aoSalvar} disabled={!alterado || ocupado}>
            {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {alterado ? 'Salvar modelo' : 'Salvo'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Nome do modelo">{(id) => <input id={id} className="campo" value={m.nome} maxLength={120} onChange={(e) => mudar({ nome: e.target.value })} />}</Campo>
        <Campo rotulo="Fonte (material, versão, páginas)">{(id) => <input id={id} className="campo" value={m.fonte} onChange={(e) => mudar({ fonte: e.target.value })} />}</Campo>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-borda bg-fundo/50 p-3 text-sm">
        <input type="checkbox" className="mt-1 size-4 accent-[#b32a2a]" checked={m.confirmado} onChange={(e) => mudar({ confirmado: e.target.checked })} />
        <span>
          <strong>Conferido com o material Alpha oficial.</strong>
          <span className="block text-suave">Marque somente depois de comparar cada atributo, perícia e graduação com o livro.</span>
        </span>
      </label>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-titulo text-lg font-semibold">Atributos</h3>
          <button className="botao-secundario py-1.5 text-xs" onClick={() => mudar({ atributos: [...m.atributos, { id: novoId(), nome: '', sigla: '' }] })}>
            <Plus className="size-3.5" /> Atributo
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {m.atributos.map((a, i) => (
            <div key={a.id} className="flex gap-2">
              <input
                className="campo w-24 uppercase"
                placeholder="Sigla"
                value={a.sigla}
                maxLength={6}
                onChange={(e) => mudar({ atributos: m.atributos.map((x, j) => (j === i ? { ...x, sigla: e.target.value.toUpperCase() } : x)) })}
                aria-label="Sigla"
              />
              <input
                className="campo flex-1"
                placeholder="Nome do atributo"
                value={a.nome}
                onChange={(e) => mudar({ atributos: m.atributos.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
                aria-label="Nome do atributo"
              />
              <button className="botao-fantasma px-2" onClick={() => mudar({ atributos: m.atributos.filter((_, j) => j !== i) })} aria-label="Remover atributo">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-sm">
          <Campo rotulo="Valor mínimo">{(id) => <input id={id} type="number" className="campo" placeholder="—" value={m.atributoMin ?? ''} onChange={(e) => mudar({ atributoMin: numOuNulo(e.target.value) })} />}</Campo>
          <Campo rotulo="Valor máximo">{(id) => <input id={id} type="number" className="campo" placeholder="—" value={m.atributoMax ?? ''} onChange={(e) => mudar({ atributoMax: numOuNulo(e.target.value) })} />}</Campo>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-titulo text-lg font-semibold">Perícias ({m.pericias.length})</h3>
          <button className="botao-secundario py-1.5 text-xs" onClick={() => mudar({ pericias: [...m.pericias, { id: novoId(), nome: '', atributoId: m.atributos[0]?.id ?? '' }] })}>
            <Plus className="size-3.5" /> Perícia
          </button>
        </div>
        <div className="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1 rolagem-fina">
          {m.pericias.map((p, i) => (
            <div key={p.id} className="flex gap-2">
              <input
                className="campo flex-1"
                placeholder="Nome da perícia"
                value={p.nome}
                onChange={(e) => mudar({ pericias: m.pericias.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
                aria-label="Nome da perícia"
              />
              <select
                className="campo w-28"
                value={p.atributoId}
                onChange={(e) => mudar({ pericias: m.pericias.map((x, j) => (j === i ? { ...x, atributoId: e.target.value } : x)) })}
                aria-label="Atributo relacionado"
              >
                <option value="">—</option>
                {m.atributos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.sigla || a.nome}
                  </option>
                ))}
              </select>
              <button className="botao-fantasma px-2" onClick={() => mudar({ pericias: m.pericias.filter((_, j) => j !== i) })} aria-label="Remover perícia">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <details className="mt-3 rounded-lg border border-borda bg-fundo/40 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-suave">Adicionar várias de uma vez</summary>
          <p className="mt-2 text-xs text-apagado">Uma perícia por linha no formato “Nome;SIGLA” (a sigla precisa existir nos atributos acima).</p>
          <textarea className="campo mt-2 min-h-28 font-mono text-sm" value={lote} onChange={(e) => setLote(e.target.value)} />
          <button className="botao-secundario mt-2" disabled={!lote.trim()} onClick={importarPericias}>
            Adicionar perícias
          </button>
        </details>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-titulo text-lg font-semibold">Graduações de perícia</h3>
          <button className="botao-secundario py-1.5 text-xs" onClick={() => mudar({ graus: [...m.graus, { id: novoId(), nome: '', valor: null }] })}>
            <Plus className="size-3.5" /> Graduação
          </button>
        </div>
        <p className="mb-2 text-xs text-apagado">Na ordem do material. A primeira é aplicada por padrão em fichas novas. Deixe o valor vazio se o material não definir um número.</p>
        <div className="flex flex-col gap-2">
          {m.graus.map((g, i) => (
            <div key={g.id} className="flex gap-2">
              <input
                className="campo flex-1"
                placeholder="Nome da graduação"
                value={g.nome}
                onChange={(e) => mudar({ graus: m.graus.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
                aria-label="Nome da graduação"
              />
              <input
                type="number"
                className="campo w-24"
                placeholder="Valor"
                value={g.valor ?? ''}
                onChange={(e) => mudar({ graus: m.graus.map((x, j) => (j === i ? { ...x, valor: numOuNulo(e.target.value) } : x)) })}
                aria-label="Valor da graduação"
              />
              <button className="botao-fantasma px-2" onClick={() => mudar({ graus: m.graus.filter((_, j) => j !== i) })} aria-label="Remover graduação">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[#b32a2a]" checked={m.periciaComValor} onChange={(e) => mudar({ periciaComValor: e.target.checked })} />
          Exibir também um campo numérico livre em cada perícia
        </label>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Campo rotulo={`${m.rotuloPerfil} (um por linha)`}>
          {(id) => <textarea id={id} className="campo min-h-32" value={m.perfis.join('\n')} onChange={(e) => mudar({ perfis: e.target.value.split('\n') })} onBlur={() => mudar({ perfis: linhas(m.perfis.join('\n')) })} />}
        </Campo>
        <Campo rotulo="Vocações (uma por linha)">
          {(id) => <textarea id={id} className="campo min-h-32" value={m.vocacoes.join('\n')} onChange={(e) => mudar({ vocacoes: e.target.value.split('\n') })} onBlur={() => mudar({ vocacoes: linhas(m.vocacoes.join('\n')) })} />}
        </Campo>
        <Campo rotulo="Categorias de habilidade (uma por linha)">
          {(id) => (
            <textarea
              id={id}
              className="campo min-h-32"
              value={m.categoriasHabilidade.join('\n')}
              onChange={(e) => mudar({ categoriasHabilidade: e.target.value.split('\n') })}
              onBlur={() => mudar({ categoriasHabilidade: linhas(m.categoriasHabilidade.join('\n')) })}
            />
          )}
        </Campo>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Campo rotulo="Rótulo do nível">{(id) => <input id={id} className="campo" value={m.rotuloNivel} onChange={(e) => mudar({ rotuloNivel: e.target.value })} />}</Campo>
        <Campo rotulo="Rótulo de perfil/classe">{(id) => <input id={id} className="campo" value={m.rotuloPerfil} onChange={(e) => mudar({ rotuloPerfil: e.target.value })} />}</Campo>
        <Campo rotulo="Nível mínimo">{(id) => <input id={id} type="number" className="campo" placeholder="—" value={m.nivelMin ?? ''} onChange={(e) => mudar({ nivelMin: numOuNulo(e.target.value) })} />}</Campo>
        <Campo rotulo="Nível máximo">{(id) => <input id={id} type="number" className="campo" placeholder="—" value={m.nivelMax ?? ''} onChange={(e) => mudar({ nivelMax: numOuNulo(e.target.value) })} />}</Campo>
      </section>
      <Campo rotulo="Observações">{(id) => <textarea id={id} className="campo min-h-20" value={m.observacoes} onChange={(e) => mudar({ observacoes: e.target.value })} />}</Campo>
    </Cartao>
  );
}

function ImportarModelo({ aberto, aoFechar, aoImportar }: { aberto: boolean; aoFechar: () => void; aoImportar: (m: ModeloRegras) => Promise<void> }) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const processar = async () => {
    setErro(null);
    try {
      const m = normalizarModelo(JSON.parse(texto));
      await aoImportar(m);
      setTexto('');
    } catch {
      setErro('JSON inválido. Use um arquivo exportado pelo Paranormal Sheets ou o formato de src/regras/op2-alpha.json.');
    }
  };
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Importar modelo (JSON)" largura="max-w-2xl">
      <input
        ref={arquivo}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) setTexto(await f.text());
        }}
      />
      <button className="botao-secundario mb-3" onClick={() => arquivo.current?.click()}>
        <FileJson className="size-4" /> Escolher arquivo
      </button>
      <textarea className="campo min-h-64 font-mono text-xs" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder='{ "nome": "...", "atributos": [...], "pericias": [...] }' />
      {erro && <p className="mt-2 text-sm text-sangue-claro">{erro}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className="botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button className="botao-primario" disabled={!texto.trim()} onClick={() => void processar()}>
          Importar
        </button>
      </div>
    </Modal>
  );
}
