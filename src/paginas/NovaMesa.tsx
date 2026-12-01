import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { useAtor } from '../ganchos/sessao';
import { useModelos } from '../ganchos/dados';
import { criarMesa } from '../dados/mesas';
import { mensagemErro } from '../dados/erros';
import { MODELO_PADRAO } from '../regras/padrao';
import { modeloPreenchido } from '../regras/modelo';
import { CabecalhoPagina } from '../componentes/Layout';
import { Campo, Cartao, MensagemErro, useAvisos } from '../componentes/ui';

export function PaginaNovaMesa() {
  const ator = useAtor();
  const modelos = useModelos(ator.uid);
  const navegar = useNavigate();
  const avisar = useAvisos();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [mestreNome, setMestreNome] = useState(ator.nome);
  const [max, setMax] = useState('5');
  const [modeloId, setModeloId] = useState(MODELO_PADRAO.id);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const opcoes = [MODELO_PADRAO, ...modelos.dados];

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const maxJogadores = parseInt(max, 10);
    if (!nome.trim()) return setErro('Informe o nome da campanha.');
    if (Number.isNaN(maxJogadores) || maxJogadores < 1 || maxJogadores > 50) return setErro('A quantidade máxima de jogadores deve ficar entre 1 e 50.');
    setOcupado(true);
    try {
      const modelo = opcoes.find((o) => o.id === modeloId) ?? null;
      const { id } = await criarMesa(db(), ator, { nome, descricao, mestreNome, maxJogadores, modelo });
      avisar('Mesa criada. Compartilhe o código de convite com os jogadores.', 'sucesso');
      navegar(`/mesas/${id}`);
    } catch (err) {
      setErro(mensagemErro(err));
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina sobretitulo="Nova campanha" titulo="Criar mesa" descricao="Você será o MESTRE desta mesa. A imagem de capa pode ser enviada no painel logo depois." />
      <Cartao documento className="p-5 sm:p-7">
        <form onSubmit={criar} className="flex flex-col gap-5">
          <Campo rotulo="Nome da campanha">
            {(id) => <input id={id} className="campo text-lg" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoFocus />}
          </Campo>
          <Campo rotulo="Descrição">
            {(id) => <textarea id={id} className="campo min-h-28" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={5000} placeholder="Premissa, tom, horários das sessões…" />}
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Nome do mestre">
              {(id) => <input id={id} className="campo" value={mestreNome} onChange={(e) => setMestreNome(e.target.value)} maxLength={80} />}
            </Campo>
            <Campo rotulo="Máximo de jogadores" dica="O mestre não ocupa vaga.">
              {(id) => <input id={id} type="number" min={1} max={50} className="campo" value={max} onChange={(e) => setMax(e.target.value)} />}
            </Campo>
          </div>
          <Campo rotulo="Modelo de regras da mesa" dica="Sugerido aos jogadores ao criarem fichas para esta campanha.">
            {(id) => (
              <select id={id} className="campo" value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
                {opcoes.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nome}
                    {!modeloPreenchido(o) ? ' (vazio)' : ''}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <p className="rounded-lg border border-borda bg-fundo/50 px-3 py-2 text-sm text-suave">
            Um <strong className="text-texto">código de convite único</strong> é gerado automaticamente. Você pode trocá-lo a qualquer momento no painel; o código antigo deixa de funcionar.
          </p>
          {erro && <MensagemErro>{erro}</MensagemErro>}
          <div className="flex justify-end gap-2">
            <Link to="/mesas" className="botao-secundario">
              Cancelar
            </Link>
            <button type="submit" className="botao-primario" disabled={ocupado}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Crown className="size-4" />}
              Criar mesa
            </button>
          </div>
        </form>
      </Cartao>
    </div>
  );
}
