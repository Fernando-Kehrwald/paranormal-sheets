import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenText, Palette, Plus, Trash2, Wrench } from 'lucide-react';
import { db } from '../../firebase';
import { excluirPersonagem, mesclarModelo } from '../../dados/personagens';
import { mensagemErro } from '../../dados/erros';
import { useModelos } from '../../ganchos/dados';
import { MODELO_PADRAO } from '../../regras/padrao';
import { modeloPreenchido, novoId, type ModeloRegras } from '../../regras/modelo';
import type { Ator, EstiloFicha, Mesa } from '../../tipos';
import { Confirmar, cx, useAvisos } from '../ui';
import type { PropsSecao } from './comum';

const ESTILOS: { id: EstiloFicha; nome: string; desc: string; amostra: string }[] = [
  { id: 'arquivo', nome: 'Arquivo', desc: 'Sóbrio, cinza-chumbo e vermelho escuro.', amostra: 'from-[#161b18] to-[#2a0f0f]' },
  { id: 'dossie', nome: 'Dossiê', desc: 'Papel antigo pautado, tom de documento secreto.', amostra: 'from-[#2b2719] to-[#3a1414]' },
  { id: 'ritual', nome: 'Ritual', desc: 'Verde muito escuro com brilho espectral.', amostra: 'from-[#0f1d16] to-[#1d3327]' },
];

export function Configuracoes({ ficha, alterar, editavel, ator, mesa }: PropsSecao & { ator: Ator; mesa: Mesa | null }) {
  const modelos = useModelos(ator.uid);
  const [modeloSel, setModeloSel] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const avisar = useAvisos();
  const navegar = useNavigate();
  const ehDono = ficha.donoId === ator.uid;

  const opcoes: ModeloRegras[] = [
    ...(mesa?.modelo ? [{ ...mesa.modelo, id: '__mesa', nome: `Modelo da mesa: ${mesa.modelo.nome}` }] : []),
    MODELO_PADRAO,
    ...modelos.dados,
  ];

  const aplicar = () => {
    const m = opcoes.find((o) => o.id === modeloSel);
    if (!m) return;
    alterar(mesclarModelo(ficha, m));
    avisar(`Modelo “${m.nome}” aplicado. Valores já preenchidos foram mantidos.`, 'sucesso');
  };

  const atualizarAtributo = (id: string, campo: 'nome' | 'sigla', valor: string) =>
    alterar({ atributos: ficha.atributos.map((a) => (a.id === id ? { ...a, [campo]: valor } : a)) });
  const atualizarPericia = (id: string, campo: 'nome' | 'atributoId', valor: string) =>
    alterar({ pericias: ficha.pericias.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)) });

  return (
    <div className="flex flex-col gap-5">
      <section className="ficha-bloco rounded-xl border p-4">
        <h3 className="mb-3 flex items-center gap-2 font-titulo text-lg font-semibold">
          <Palette className="ficha-acento size-4" /> Estilo visual da ficha
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {ESTILOS.map((e) => (
            <button
              key={e.id}
              type="button"
              disabled={!editavel}
              onClick={() => alterar({ estilo: e.id })}
              aria-pressed={ficha.estilo === e.id}
              className={cx(
                'rounded-xl border p-3 text-left transition',
                ficha.estilo === e.id ? 'border-sangue-claro ring-2 ring-sangue/30' : 'border-borda hover:border-borda-forte',
              )}
            >
              <div className={cx('mb-2 h-12 rounded-lg bg-gradient-to-br', e.amostra)} />
              <p className="font-titulo font-semibold">{e.nome}</p>
              <p className="text-xs text-suave">{e.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {editavel && (
        <section className="ficha-bloco rounded-xl border p-4">
          <h3 className="mb-1 flex items-center gap-2 font-titulo text-lg font-semibold">
            <BookOpenText className="ficha-acento size-4" /> Modelo de regras
          </h3>
          <p className="mb-3 text-sm text-suave">
            Modelo atual: <strong className="text-texto">{ficha.regras.modeloNome || 'nenhum'}</strong>. Aplicar um modelo acrescenta os atributos e perícias que
            faltam e atualiza graduações, perfis e vocações sugeridos — sem apagar valores já preenchidos.
          </p>
          <div className="flex flex-wrap gap-2">
            <select className="campo w-auto min-w-60 flex-1" value={modeloSel} onChange={(e) => setModeloSel(e.target.value)} aria-label="Escolher modelo de regras">
              <option value="">Escolha um modelo…</option>
              {opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                  {!modeloPreenchido(o) ? ' (vazio)' : o.confirmado ? ' ✓' : ' (a confirmar)'}
                </option>
              ))}
            </select>
            <button type="button" className="botao-secundario" disabled={!modeloSel} onClick={aplicar}>
              Aplicar modelo
            </button>
          </div>
        </section>
      )}

      {editavel && (
        <section className="ficha-bloco rounded-xl border p-4">
          <h3 className="mb-1 flex items-center gap-2 font-titulo text-lg font-semibold">
            <Wrench className="ficha-acento size-4" /> Estrutura da ficha
          </h3>
          <p className="mb-4 text-sm text-suave">Ajustes manuais de atributos e perícias desta ficha. Use apenas dados do material Alpha.</p>

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="rotulo">Atributos</p>
                <button
                  type="button"
                  className="botao-fantasma py-1 text-xs"
                  onClick={() => alterar({ atributos: [...ficha.atributos, { id: novoId(), nome: 'Novo atributo', sigla: 'NOV', valor: ficha.regras.atributoMin ?? 0 }] })}
                >
                  <Plus className="size-3.5" /> Adicionar
                </button>
              </div>
              <ul className="flex flex-col gap-2">
                {ficha.atributos.map((a) => (
                  <li key={a.id} className="flex gap-2">
                    <input className="campo w-20 py-1.5 text-sm uppercase" value={a.sigla} maxLength={6} onChange={(e) => atualizarAtributo(a.id, 'sigla', e.target.value.toUpperCase())} aria-label="Sigla" />
                    <input className="campo flex-1 py-1.5 text-sm" value={a.nome} maxLength={60} onChange={(e) => atualizarAtributo(a.id, 'nome', e.target.value)} aria-label="Nome do atributo" />
                    <button type="button" className="botao-fantasma px-2" onClick={() => alterar({ atributos: ficha.atributos.filter((x) => x.id !== a.id) })} aria-label={`Remover ${a.nome}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs text-suave">
                  Valor mínimo
                  <input
                    type="number"
                    className="campo py-1.5"
                    value={ficha.regras.atributoMin ?? ''}
                    placeholder="sem limite"
                    onChange={(e) => alterar({ regras: { ...ficha.regras, atributoMin: e.target.value === '' ? null : parseInt(e.target.value, 10) } })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-suave">
                  Valor máximo
                  <input
                    type="number"
                    className="campo py-1.5"
                    value={ficha.regras.atributoMax ?? ''}
                    placeholder="sem limite"
                    onChange={(e) => alterar({ regras: { ...ficha.regras, atributoMax: e.target.value === '' ? null : parseInt(e.target.value, 10) } })}
                  />
                </label>
              </div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="rotulo">Perícias</p>
                <button
                  type="button"
                  className="botao-fantasma py-1 text-xs"
                  onClick={() =>
                    alterar({
                      pericias: [
                        ...ficha.pericias,
                        { id: novoId(), nome: 'Nova perícia', atributoId: ficha.atributos[0]?.id ?? '', grauId: ficha.regras.graus[0]?.id ?? '', valor: ficha.regras.periciaComValor ? 0 : null },
                      ],
                    })
                  }
                >
                  <Plus className="size-3.5" /> Adicionar
                </button>
              </div>
              <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto rolagem-fina pr-1">
                {ficha.pericias.map((p) => (
                  <li key={p.id} className="flex gap-2">
                    <input className="campo flex-1 py-1.5 text-sm" value={p.nome} maxLength={60} onChange={(e) => atualizarPericia(p.id, 'nome', e.target.value)} aria-label="Nome da perícia" />
                    <select className="campo w-24 py-1.5 text-sm" value={p.atributoId} onChange={(e) => atualizarPericia(p.id, 'atributoId', e.target.value)} aria-label="Atributo relacionado">
                      <option value="">—</option>
                      {ficha.atributos.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.sigla}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="botao-fantasma px-2" onClick={() => alterar({ pericias: ficha.pericias.filter((x) => x.id !== p.id) })} aria-label={`Remover ${p.nome}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {ehDono && (
        <section className="rounded-xl border border-sangue/40 bg-sangue/5 p-4">
          <h3 className="font-titulo text-lg font-semibold text-sangue-claro">Zona de perigo</h3>
          <p className="mb-3 text-sm text-suave">Excluir a ficha remove o personagem da sua conta e de qualquer mesa. Não é possível desfazer.</p>
          <button type="button" className="botao-perigo" onClick={() => setConfirmarExclusao(true)}>
            <Trash2 className="size-4" /> Excluir ficha
          </button>
        </section>
      )}

      <Confirmar
        aberto={confirmarExclusao}
        titulo="Excluir ficha?"
        texto={
          <>
            A ficha de <strong className="text-texto">{ficha.nome}</strong> será excluída permanentemente.
          </>
        }
        rotuloConfirmar="Excluir"
        perigo
        aoCancelar={() => setConfirmarExclusao(false)}
        aoConfirmar={async () => {
          try {
            await excluirPersonagem(db(), ator, ficha.id);
            avisar('Ficha excluída.', 'info');
            navegar('/fichas');
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
          } finally {
            setConfirmarExclusao(false);
          }
        }}
      />
    </div>
  );
}
