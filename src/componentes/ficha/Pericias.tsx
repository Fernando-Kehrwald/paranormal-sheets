import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { PropsSecao } from './comum';
import { Vazio } from '../ui';

export function Pericias({ ficha, alterar, editavel }: PropsSecao) {
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<'nome' | 'atributo'>('nome');
  const { graus, periciaComValor } = ficha.regras;
  const siglas = useMemo(() => new Map(ficha.atributos.map((a) => [a.id, a.sigla])), [ficha.atributos]);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrada = ficha.pericias.filter((p) => !termo || p.nome.toLowerCase().includes(termo));
    return [...filtrada].sort((a, b) =>
      ordem === 'nome'
        ? a.nome.localeCompare(b.nome, 'pt-BR')
        : (siglas.get(a.atributoId) ?? '').localeCompare(siglas.get(b.atributoId) ?? '', 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'),
    );
  }, [ficha.pericias, busca, ordem, siglas]);

  if (ficha.pericias.length === 0) {
    return (
      <Vazio icone={<BookOpen className="size-7" />} titulo="Nenhuma perícia definida">
        As perícias e seus atributos vêm do modelo de regras. Aplique um modelo preenchido com o material Alpha ou adicione-as em
        <strong> Configurações → Estrutura da ficha</strong>.
      </Vazio>
    );
  }

  const atualizar = (id: string, mudanca: { grauId?: string; valor?: number | null }) =>
    alterar({ pericias: ficha.pericias.map((p) => (p.id === id ? { ...p, ...mudanca } : p)) });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-apagado" />
          <input className="campo pl-9" placeholder="Buscar perícia" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar perícia" />
        </div>
        <select className="campo w-auto" value={ordem} onChange={(e) => setOrdem(e.target.value as 'nome' | 'atributo')} aria-label="Ordenar perícias">
          <option value="nome">Ordenar por nome</option>
          <option value="atributo">Ordenar por atributo</option>
        </select>
      </div>
      {graus.length === 0 && !periciaComValor && (
        <p className="mb-3 rounded-lg border border-alerta/30 bg-alerta/5 px-3 py-2 text-xs text-alerta">
          O modelo desta ficha não define graduações nem valores de perícia. Configure-os conforme o material Alpha em Modelos de regras.
        </p>
      )}
      <ul className="divide-y divide-borda overflow-hidden rounded-xl border border-borda">
        {lista.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 bg-painel-2/40 px-3 py-2.5 sm:flex-nowrap" data-pericia={p.id}>
            <BookOpen className="size-4 shrink-0 text-apagado" />
            <span className="min-w-0 flex-1 font-medium">{p.nome}</span>
            <span className="etiqueta border-borda-forte text-suave" title="Atributo relacionado">
              {siglas.get(p.atributoId) ?? '—'}
            </span>
            {graus.length > 0 && (
              <select
                className="campo w-auto py-1.5 text-sm"
                value={p.grauId}
                disabled={!editavel}
                onChange={(e) => atualizar(p.id, { grauId: e.target.value })}
                aria-label={`Graduação em ${p.nome}`}
              >
                {!graus.some((g) => g.id === p.grauId) && <option value={p.grauId}>—</option>}
                {graus.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nome}
                    {g.valor !== null ? ` (${g.valor >= 0 ? '+' : ''}${g.valor})` : ''}
                  </option>
                ))}
              </select>
            )}
            {periciaComValor && (
              <input
                type="number"
                inputMode="numeric"
                className="campo w-20 py-1.5 text-center text-sm"
                value={p.valor ?? 0}
                disabled={!editavel}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  atualizar(p.id, { valor: Number.isNaN(v) ? 0 : v });
                }}
                aria-label={`Valor em ${p.nome}`}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
