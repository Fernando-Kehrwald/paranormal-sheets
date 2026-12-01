import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { useAtor } from '../ganchos/sessao';
import { useMesa, useModelos } from '../ganchos/dados';
import { criarPersonagem } from '../dados/personagens';
import { vincularPersonagem } from '../dados/mesas';
import { mensagemErro } from '../dados/erros';
import { MODELO_PADRAO } from '../regras/padrao';
import { modeloPreenchido, type ModeloRegras } from '../regras/modelo';
import { CabecalhoPagina } from '../componentes/Layout';
import { Campo, Cartao, MensagemErro, useAvisos } from '../componentes/ui';

export function PaginaNovaFicha() {
  const ator = useAtor();
  const [params] = useSearchParams();
  const mesaId = params.get('mesa');
  const mesa = useMesa(mesaId);
  const modelos = useModelos(ator.uid);
  const navegar = useNavigate();
  const avisar = useAvisos();
  const [nome, setNome] = useState('');
  const [modeloId, setModeloId] = useState('');
  const [pv, setPv] = useState('');
  const [pd, setPd] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const opcoes: ModeloRegras[] = [
    ...(mesa.dados?.modelo ? [{ ...mesa.dados.modelo, id: '__mesa', nome: `Modelo da mesa: ${mesa.dados.modelo.nome}` }] : []),
    MODELO_PADRAO,
    ...modelos.dados,
  ];

  // Prefere o modelo da mesa; depois o primeiro modelo preenchido.
  useEffect(() => {
    if (modeloId) return;
    const preferido = opcoes.find((o) => o.id === '__mesa') ?? opcoes.find(modeloPreenchido) ?? MODELO_PADRAO;
    setModeloId(preferido.id);
  }, [opcoes, modeloId]);

  const modelo = opcoes.find((o) => o.id === modeloId) ?? MODELO_PADRAO;

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim()) return setErro('Dê um nome ao personagem.');
    const pvMax = parseInt(pv, 10);
    const pdMax = parseInt(pd, 10);
    if (Number.isNaN(pvMax) || pvMax < 0 || Number.isNaN(pdMax) || pdMax < 0) return setErro('Informe os valores máximos de PV e PD (0 a 9999).');
    setOcupado(true);
    try {
      const pid = await criarPersonagem(db(), ator, { nome, modelo, pvMax, pdMax });
      if (mesaId) {
        await vincularPersonagem(db(), ator, mesaId, pid);
        avisar('Personagem criado e vinculado à mesa.', 'sucesso');
        navegar(`/mesas/${mesaId}/fichas/${pid}`);
      } else {
        avisar('Personagem criado.', 'sucesso');
        navegar(`/fichas/${pid}`);
      }
    } catch (err) {
      setErro(mensagemErro(err));
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina
        sobretitulo={mesa.dados ? `Para a mesa ${mesa.dados.nome}` : 'Novo registro'}
        titulo="Criar personagem"
        descricao="Comece pelo essencial. Retrato, atributos, perícias, habilidades e equipamentos são preenchidos na ficha em seguida."
      />
      <Cartao documento className="p-5 sm:p-7">
        <form onSubmit={criar} className="flex flex-col gap-5">
          <Campo rotulo="Nome do personagem">
            {(id) => <input id={id} className="campo text-lg" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoFocus />}
          </Campo>
          <Campo
            rotulo="Modelo de regras"
            dica={
              modeloPreenchido(modelo)
                ? `${modelo.atributos.length} atributos e ${modelo.pericias.length} perícias serão adicionados à ficha${modelo.confirmado ? '' : ' (modelo ainda não confirmado com o material oficial)'}.`
                : 'Este modelo está vazio: a ficha começa sem atributos e perícias. Preencha o modelo com o material Alpha em “Modelos de regras” ou edite a estrutura na própria ficha.'
            }
          >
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="PV máximo" dica="Calcule conforme as regras Alpha do seu personagem.">
              {(id) => <input id={id} type="number" inputMode="numeric" min={0} max={9999} className="campo" value={pv} onChange={(e) => setPv(e.target.value)} />}
            </Campo>
            <Campo rotulo="PD máximo" dica="Calcule conforme as regras Alpha do seu personagem.">
              {(id) => <input id={id} type="number" inputMode="numeric" min={0} max={9999} className="campo" value={pd} onChange={(e) => setPd(e.target.value)} />}
            </Campo>
          </div>
          {erro && <MensagemErro>{erro}</MensagemErro>}
          <div className="flex justify-end gap-2">
            <Link to={mesaId ? `/mesas/${mesaId}` : '/fichas'} className="botao-secundario">
              Cancelar
            </Link>
            <button type="submit" className="botao-primario" disabled={ocupado}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <FilePlus2 className="size-4" />}
              Criar ficha
            </button>
          </div>
        </form>
      </Cartao>
    </div>
  );
}
