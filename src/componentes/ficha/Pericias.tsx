import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, GraduationCap, Search } from 'lucide-react';
import { DADOS, periciaTreinada } from '../../regras/dados';
import type { PropsSecaoDados } from './comum';
import { ConsultaEscala, RotuloDado, SeletorDado } from '../Dado';
import { cx, Vazio } from '../ui';

type Ordem = 'nome' | 'atributo' | 'dado';

export function Pericias({ ficha, editavel, aoDefinirDado }: PropsSecaoDados) {
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<Ordem>('nome');
  const [soTreinadas, setSoTreinadas] = useState(false);
  const siglas = useMemo(() => new Map(ficha.atributos.map((a) => [a.id, a.sigla])), [ficha.atributos]);
  const dados = ficha.dadosPericias;
  const treinadas = ficha.pericias.filter((p) => periciaTreinada(dados[p.id])).length;
  const revisar = ficha.pericias.filter((p) => p.revisar).length;

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const posicao = (id: string) => (dados[id] ? DADOS.indexOf(dados[id]) : -1);
    const filtrada = ficha.pericias.filter((p) => (!termo || p.nome.toLowerCase().includes(termo)) && (!soTreinadas || periciaTreinada(dados[p.id])));
    return [...filtrada].sort((a, b) => {
      if (ordem === 'atributo') return (siglas.get(a.atributoId) ?? '').localeCompare(siglas.get(b.atributoId) ?? '', 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR');
      if (ordem === 'dado') return posicao(b.id) - posicao(a.id) || a.nome.localeCompare(b.nome, 'pt-BR');
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [ficha.pericias, busca, ordem, soTreinadas, siglas, dados]);

  if (ficha.pericias.length === 0) {
    return (
      <Vazio icone={<BookOpen className="size-7" />} titulo="Nenhuma perícia definida">
        As perícias e seus atributos vêm do modelo de regras. Aplique um modelo preenchido com o material Alpha ou adicione-as em
        <strong> Configurações → Estrutura da ficha</strong>.
      </Vazio>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-apagado" />
          <input className="campo pl-9" placeholder="Buscar perícia" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar perícia" />
        </div>
        <select className="campo w-auto" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar perícias">
          <option value="nome">Ordenar por nome</option>
          <option value="atributo">Ordenar por atributo</option>
          <option value="dado">Ordenar por dado</option>
        </select>
        <button
          type="button"
          aria-pressed={soTreinadas}
          onClick={() => setSoTreinadas((v) => !v)}
          className={cx('botao', soTreinadas ? 'border-sucesso/60 bg-sucesso/15 text-sucesso' : 'border-borda-forte bg-painel-2 text-suave hover:text-texto')}
        >
          <GraduationCap className="size-4" /> Somente treinadas
        </button>
      </div>
      <p className="text-sm text-suave" data-contagem-treinadas={treinadas}>
        <strong className="text-texto">{treinadas}</strong> de {ficha.pericias.length} perícias treinadas (d6 ou mais).
        {revisar > 0 && (
          <span className="ml-2 inline-flex items-center gap-1 text-alerta">
            <AlertTriangle className="size-3.5" /> {revisar} para revisar
          </span>
        )}
      </p>
      <ul className="divide-y divide-borda overflow-hidden rounded-xl border border-borda">
        {lista.map((p) => (
          <li
            key={p.id}
            className={cx('flex flex-wrap items-center gap-x-3 gap-y-2 bg-painel-2/40 px-3 py-2.5', p.revisar && 'bg-alerta/5')}
            data-pericia={p.id}
          >
            <div className="flex min-w-0 flex-1 basis-56 items-center gap-2">
              <BookOpen className="size-4 shrink-0 text-apagado" />
              <span className="min-w-0 truncate font-medium">{p.nome}</span>
              <span className="etiqueta shrink-0 border-borda-forte text-suave" title="Atributo relacionado">
                {siglas.get(p.atributoId) ?? '—'}
              </span>
            </div>
            <div className="min-w-44 basis-44">
              <RotuloDado dado={dados[p.id]} tipo="pericia" />
            </div>
            {editavel && <SeletorDado valor={dados[p.id]} tipo="pericia" tamanho="sm" rotulo={`Dado de ${p.nome}`} aoEscolher={(d) => aoDefinirDado('pericia', p.id, d)} />}
            {p.revisar && (
              <p className="flex w-full items-start gap-1.5 text-xs text-alerta" data-revisar>
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                Revisar: valor da ficha antiga sem correspondência na escala ({p.valorAnterior ?? 'sem valor'}). Escolha o dado para concluir.
              </p>
            )}
          </li>
        ))}
        {lista.length === 0 && <li className="px-3 py-6 text-center text-sm text-suave">Nenhuma perícia encontrada.</li>}
      </ul>
      <ConsultaEscala tipo="pericia" />
    </div>
  );
}
