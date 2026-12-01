import { Backpack, Minus, Package, Plus, Shield, Swords, Trash2, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { novoId } from '../../regras/modelo';
import { CATEGORIAS_ITEM, type CategoriaItem, type Item } from '../../tipos';
import type { PropsSecao } from './comum';

const ICONES: Record<CategoriaItem, ReactNode> = {
  arma: <Swords className="size-4" />,
  protecao: <Shield className="size-4" />,
  equipamento: <Wrench className="size-4" />,
  item: <Package className="size-4" />,
};

export function Equipamentos({ ficha, alterar, editavel }: PropsSecao) {
  const atualizar = (id: string, m: Partial<Item>) => alterar({ equipamentos: ficha.equipamentos.map((i) => (i.id === id ? { ...i, ...m } : i)) });
  const remover = (id: string) => alterar({ equipamentos: ficha.equipamentos.filter((i) => i.id !== id) });
  const adicionar = (categoria: CategoriaItem) =>
    alterar({ equipamentos: [...ficha.equipamentos, { id: novoId(), categoria, nome: '', descricao: '', quantidade: 1 }] });
  const mover = (id: string, direcao: -1 | 1) => {
    const lista = [...ficha.equipamentos];
    const i = lista.findIndex((x) => x.id === id);
    const cat = lista[i].categoria;
    let j = i + direcao;
    while (j >= 0 && j < lista.length && lista[j].categoria !== cat) j += direcao;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    alterar({ equipamentos: lista });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 xl:grid-cols-2">
        {CATEGORIAS_ITEM.map((cat) => {
          const itens = ficha.equipamentos.filter((i) => i.categoria === cat.id);
          return (
            <section key={cat.id} className="ficha-bloco rounded-xl border p-4" data-categoria={cat.id}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-titulo text-lg font-semibold">
                  <span className="ficha-acento">{ICONES[cat.id]}</span>
                  {cat.plural}
                  <span className="text-sm font-normal text-suave">({itens.length})</span>
                </h3>
                {editavel && (
                  <button type="button" className="botao-secundario py-1.5" onClick={() => adicionar(cat.id)}>
                    <Plus className="size-4" /> Adicionar
                  </button>
                )}
              </div>
              {itens.length === 0 ? (
                <p className="py-3 text-center text-sm text-apagado">Nenhum registro.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {itens.map((item) => (
                    <li key={item.id} className="rounded-lg border border-borda bg-fundo/40 p-3">
                      {editavel ? (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              className="campo flex-1 py-1.5"
                              value={item.nome}
                              placeholder={`Nome (${cat.nome.toLowerCase()})`}
                              onChange={(e) => atualizar(item.id, { nome: e.target.value })}
                              aria-label="Nome do item"
                              maxLength={120}
                            />
                            <div className="flex items-center rounded-lg border border-borda">
                              <button type="button" className="px-2 py-2 text-suave hover:text-texto" onClick={() => atualizar(item.id, { quantidade: Math.max(0, item.quantidade - 1) })} aria-label="Diminuir quantidade">
                                <Minus className="size-3.5" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                className="w-12 bg-transparent text-center text-sm tabular-nums outline-none"
                                value={item.quantidade}
                                onChange={(e) => atualizar(item.id, { quantidade: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                aria-label="Quantidade"
                              />
                              <button type="button" className="px-2 py-2 text-suave hover:text-texto" onClick={() => atualizar(item.id, { quantidade: item.quantidade + 1 })} aria-label="Aumentar quantidade">
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                          </div>
                          <textarea
                            className="campo min-h-14 py-1.5 text-sm"
                            value={item.descricao}
                            placeholder="Descrição"
                            onChange={(e) => atualizar(item.id, { descricao: e.target.value })}
                            aria-label="Descrição do item"
                          />
                          <div className="flex justify-end gap-1">
                            <button type="button" className="botao-fantasma px-2 py-1 text-xs" onClick={() => mover(item.id, -1)} aria-label="Mover para cima">
                              ↑
                            </button>
                            <button type="button" className="botao-fantasma px-2 py-1 text-xs" onClick={() => mover(item.id, 1)} aria-label="Mover para baixo">
                              ↓
                            </button>
                            <button type="button" className="botao-fantasma px-2 py-1 text-xs hover:text-sangue-claro" onClick={() => remover(item.id)} aria-label="Remover item">
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{item.nome || 'Sem nome'}</span>
                            <span className="etiqueta border-borda-forte text-suave">×{item.quantidade}</span>
                          </div>
                          {item.descricao && <p className="mt-1 whitespace-pre-wrap text-sm text-suave">{item.descricao}</p>}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <section className="ficha-bloco rounded-xl border p-4">
        <h3 className="mb-2 flex items-center gap-2 font-titulo text-lg font-semibold">
          <Backpack className="ficha-acento size-4" /> Inventário e observações
        </h3>
        <textarea
          className="campo min-h-36"
          value={ficha.inventario}
          disabled={!editavel}
          onChange={(e) => alterar({ inventario: e.target.value })}
          placeholder="Anotações livres sobre o inventário, carga, itens guardados, dinheiro…"
          aria-label="Inventário e observações"
        />
      </section>
    </div>
  );
}
