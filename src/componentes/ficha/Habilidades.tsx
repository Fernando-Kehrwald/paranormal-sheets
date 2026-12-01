import { useState } from 'react';
import { ChevronDown, Plus, Sparkles, Trash2 } from 'lucide-react';
import { novoId } from '../../regras/modelo';
import type { Habilidade } from '../../tipos';
import type { PropsSecao } from './comum';
import { cx, Vazio } from '../ui';

export function Habilidades({ ficha, alterar, editavel }: PropsSecao) {
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState('');
  const categorias = Array.from(new Set([...ficha.regras.categoriasHabilidade, ...ficha.habilidades.map((h) => h.categoria).filter(Boolean)]));
  const lista = ficha.habilidades.filter((h) => !filtro || h.categoria === filtro);

  const alternar = (id: string) =>
    setAbertas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const atualizar = (id: string, m: Partial<Habilidade>) => alterar({ habilidades: ficha.habilidades.map((h) => (h.id === id ? { ...h, ...m } : h)) });
  const adicionar = () => {
    const nova: Habilidade = { id: novoId(), nome: 'Nova habilidade', descricao: '', categoria: filtro, observacoes: '' };
    alterar({ habilidades: [...ficha.habilidades, nova] });
    setAbertas((s) => new Set(s).add(nova.id));
  };
  const remover = (id: string) => alterar({ habilidades: ficha.habilidades.filter((h) => h.id !== id) });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {categorias.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {['', ...categorias].map((c) => (
              <button
                key={c || 'todas'}
                type="button"
                onClick={() => setFiltro(c)}
                className={cx('etiqueta', filtro === c ? 'border-sangue-vivo/70 bg-sangue/20 text-texto' : 'border-borda-forte text-suave hover:text-texto')}
              >
                {c || 'Todas'}
              </button>
            ))}
          </div>
        )}
        <div className="flex-1" />
        {editavel && (
          <button type="button" className="botao-primario" onClick={adicionar}>
            <Plus className="size-4" /> Adicionar habilidade
          </button>
        )}
      </div>
      {lista.length === 0 ? (
        <Vazio icone={<Sparkles className="size-7" />} titulo="Nenhuma habilidade cadastrada">
          Registre aqui as habilidades do personagem com nome, descrição, categoria e observações.
        </Vazio>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {lista.map((h) => {
            const aberta = abertas.has(h.id);
            return (
              <article key={h.id} className="ficha-bloco overflow-hidden rounded-xl border" data-habilidade={h.id}>
                <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => alternar(h.id)} aria-expanded={aberta}>
                  <Sparkles className="ficha-acento size-4 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-titulo font-semibold">{h.nome || 'Sem nome'}</span>
                    {!aberta && h.descricao && <span className="line-clamp-1 text-xs text-suave">{h.descricao}</span>}
                  </span>
                  {h.categoria && <span className="etiqueta border-borda-forte text-suave">{h.categoria}</span>}
                  <ChevronDown className={cx('size-4 shrink-0 text-suave transition-transform', aberta && 'rotate-180')} />
                </button>
                {aberta && (
                  <div className="surgir flex flex-col gap-3 border-t border-borda px-4 pb-4 pt-3">
                    {editavel ? (
                      <>
                        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
                          <input className="campo" value={h.nome} onChange={(e) => atualizar(h.id, { nome: e.target.value })} aria-label="Nome da habilidade" placeholder="Nome" maxLength={120} />
                          <input
                            className="campo"
                            value={h.categoria}
                            list={`categorias-${ficha.id}`}
                            onChange={(e) => atualizar(h.id, { categoria: e.target.value })}
                            aria-label="Categoria"
                            placeholder="Categoria (opcional)"
                            maxLength={60}
                          />
                        </div>
                        <textarea className="campo min-h-28" value={h.descricao} onChange={(e) => atualizar(h.id, { descricao: e.target.value })} aria-label="Descrição" placeholder="Descrição" />
                        <textarea className="campo min-h-16" value={h.observacoes} onChange={(e) => atualizar(h.id, { observacoes: e.target.value })} aria-label="Observações" placeholder="Observações" />
                        <div className="flex justify-end">
                          <button type="button" className="botao-perigo" onClick={() => remover(h.id)}>
                            <Trash2 className="size-4" /> Remover
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="whitespace-pre-wrap text-sm text-texto">{h.descricao || 'Sem descrição.'}</p>
                        {h.observacoes && (
                          <p className="whitespace-pre-wrap rounded-lg bg-black/20 p-2 text-sm text-suave">
                            <span className="rotulo mr-2">Obs.</span>
                            {h.observacoes}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <datalist id={`categorias-${ficha.id}`}>
        {categorias.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </div>
  );
}
