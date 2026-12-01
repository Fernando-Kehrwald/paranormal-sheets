import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DoorOpen, Loader2, Search } from 'lucide-react';
import { db } from '../firebase';
import { useAtor } from '../ganchos/sessao';
import { buscarConvite, entrarNaMesa, normalizarCodigo } from '../dados/mesas';
import { mensagemErro } from '../dados/erros';
import { CabecalhoPagina } from '../componentes/Layout';
import { Campo, Cartao, MensagemErro, useAvisos } from '../componentes/ui';
import type { Convite } from '../tipos';

export function PaginaEntrarMesa() {
  const ator = useAtor();
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(normalizarCodigo(params.get('codigo') ?? ''));
  const [convite, setConvite] = useState<(Convite & { codigo: string }) | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const navegar = useNavigate();
  const avisar = useAvisos();

  async function consultar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setConvite(null);
    setOcupado(true);
    try {
      const c = await buscarConvite(db(), codigo);
      if (!c) setErro('Código de convite não encontrado. Confira com o mestre.');
      else setConvite(c);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setOcupado(false);
    }
  }

  async function entrar() {
    if (!convite) return;
    setErro(null);
    setOcupado(true);
    try {
      const mesaId = await entrarNaMesa(db(), ator, convite.codigo);
      avisar(`Você entrou em “${convite.nomeMesa}”. Agora escolha ou crie sua ficha.`, 'sucesso');
      navegar(`/mesas/${mesaId}`);
    } catch (err) {
      setErro(mensagemErro(err));
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <CabecalhoPagina sobretitulo="Convite" titulo="Entrar em uma mesa" descricao="Digite o código de convite fornecido pelo mestre." />
      <Cartao documento className="p-5 sm:p-7">
        <form onSubmit={consultar} className="flex flex-col gap-4">
          <Campo rotulo="Código de convite">
            {(id) => (
              <input
                id={id}
                className="campo text-center font-maquina text-2xl tracking-[0.35em] uppercase"
                value={codigo}
                onChange={(e) => {
                  setCodigo(normalizarCodigo(e.target.value));
                  setConvite(null);
                }}
                placeholder="XXXXXXXX"
                autoComplete="off"
                autoFocus
              />
            )}
          </Campo>
          {!convite && (
            <button type="submit" className="botao-secundario h-11" disabled={ocupado || codigo.length < 4}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
              Procurar mesa
            </button>
          )}
        </form>
        {convite && (
          <div className="surgir mt-5 rounded-xl border border-borda-forte bg-fundo/60 p-4">
            <p className="rotulo-maquina">Mesa encontrada</p>
            <p className="mt-1 font-titulo text-2xl font-semibold">{convite.nomeMesa}</p>
            <p className="text-sm text-suave">Mestre: {convite.mestreNome}</p>
            <button className="botao-primario mt-4 h-11 w-full" onClick={() => void entrar()} disabled={ocupado}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <DoorOpen className="size-4" />}
              Entrar na mesa
            </button>
          </div>
        )}
        {erro && (
          <div className="mt-4">
            <MensagemErro>{erro}</MensagemErro>
          </div>
        )}
      </Cartao>
    </div>
  );
}
