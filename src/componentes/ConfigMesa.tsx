import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { atualizarMesa, excluirMesa } from '../dados/mesas';
import { mensagemErro } from '../dados/erros';
import { useModelos } from '../ganchos/dados';
import { MODELO_PADRAO } from '../regras/padrao';
import { modeloPreenchido } from '../regras/modelo';
import type { Ator, Mesa } from '../tipos';
import { SeletorImagem } from './SeletorImagem';
import { Campo, Confirmar, MensagemErro, Modal, useAvisos } from './ui';

export function ConfigMesa({ aberto, aoFechar, mesa, ator }: { aberto: boolean; aoFechar: () => void; mesa: Mesa; ator: Ator }) {
  const modelos = useModelos(ator.uid);
  const [nome, setNome] = useState(mesa.nome);
  const [descricao, setDescricao] = useState(mesa.descricao);
  const [mestreNome, setMestreNome] = useState(mesa.mestreNome);
  const [max, setMax] = useState(String(mesa.maxJogadores));
  const [modeloId, setModeloId] = useState('__atual');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const avisar = useAvisos();
  const navegar = useNavigate();

  useEffect(() => {
    if (aberto) {
      setNome(mesa.nome);
      setDescricao(mesa.descricao);
      setMestreNome(mesa.mestreNome);
      setMax(String(mesa.maxJogadores));
      setModeloId('__atual');
      setErro(null);
    }
  }, [aberto, mesa]);

  async function salvar() {
    setErro(null);
    const maxJogadores = parseInt(max, 10);
    if (!nome.trim()) return setErro('Informe o nome da campanha.');
    if (Number.isNaN(maxJogadores) || maxJogadores < Math.max(1, mesa.totalJogadores) || maxJogadores > 50)
      return setErro(`O máximo deve ficar entre ${Math.max(1, mesa.totalJogadores)} (jogadores atuais) e 50.`);
    setOcupado(true);
    try {
      const opcoes = [MODELO_PADRAO, ...modelos.dados];
      const modelo = modeloId === '__atual' ? undefined : modeloId === '__nenhum' ? null : (opcoes.find((o) => o.id === modeloId) ?? undefined);
      await atualizarMesa(db(), mesa, {
        nome: nome.trim().slice(0, 120),
        descricao: descricao.slice(0, 5000),
        mestreNome: mestreNome.trim().slice(0, 80) || ator.nome,
        maxJogadores,
        ...(modelo !== undefined ? { modelo } : {}),
      });
      avisar('Mesa atualizada.', 'sucesso');
      aoFechar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Configurar mesa" largura="max-w-2xl">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borda bg-fundo/50 p-3">
          <div>
            <p className="rotulo">Imagem de capa</p>
            <p className="text-xs text-apagado">Reduzida e comprimida no navegador (até 100 KiB).</p>
          </div>
          <SeletorImagem
            alvo={{ tipo: 'capa', mesaId: mesa.id }}
            temImagem={mesa.capaVersao > 0}
            ladoMaior={960}
            proporcao={16 / 6}
            rotulo="Enviar capa"
            icone={<ImagePlus className="size-4" />}
            aoTrocar={(versao) => atualizarMesa(db(), mesa, { capaVersao: versao })}
          />
        </div>
        <Campo rotulo="Nome da campanha">{(id) => <input id={id} className="campo" value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} />}</Campo>
        <Campo rotulo="Descrição">{(id) => <textarea id={id} className="campo min-h-28" value={descricao} maxLength={5000} onChange={(e) => setDescricao(e.target.value)} />}</Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome do mestre">{(id) => <input id={id} className="campo" value={mestreNome} maxLength={80} onChange={(e) => setMestreNome(e.target.value)} />}</Campo>
          <Campo rotulo="Máximo de jogadores" dica={`${mesa.totalJogadores} jogador(es) na mesa agora.`}>
            {(id) => <input id={id} type="number" min={Math.max(1, mesa.totalJogadores)} max={50} className="campo" value={max} onChange={(e) => setMax(e.target.value)} />}
          </Campo>
        </div>
        <Campo rotulo="Modelo de regras da mesa" dica="Os jogadores podem aplicá-lo às próprias fichas.">
          {(id) => (
            <select id={id} className="campo" value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
              <option value="__atual">Manter: {mesa.modelo?.nome ?? 'nenhum'}</option>
              <option value="__nenhum">Nenhum</option>
              {[MODELO_PADRAO, ...modelos.dados].map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                  {!modeloPreenchido(o) ? ' (vazio)' : ''}
                </option>
              ))}
            </select>
          )}
        </Campo>
        {erro && <MensagemErro>{erro}</MensagemErro>}
        <div className="flex flex-wrap justify-between gap-2">
          <button className="botao-perigo" onClick={() => setExcluir(true)}>
            <Trash2 className="size-4" /> Excluir mesa
          </button>
          <div className="flex gap-2">
            <button className="botao-secundario" onClick={aoFechar}>
              Cancelar
            </button>
            <button className="botao-primario" onClick={() => void salvar()} disabled={ocupado}>
              {ocupado && <Loader2 className="size-4 animate-spin" />}
              Salvar
            </button>
          </div>
        </div>
      </div>
      <Confirmar
        aberto={excluir}
        titulo="Excluir mesa?"
        texto="Todos os jogadores serão desvinculados e o código de convite deixará de funcionar. As fichas continuam nas contas dos jogadores. Não é possível desfazer."
        rotuloConfirmar="Excluir mesa"
        perigo
        aoCancelar={() => setExcluir(false)}
        aoConfirmar={async () => {
          try {
            await excluirMesa(db(), mesa);
            avisar('Mesa excluída.', 'info');
            navegar('/mesas');
          } catch (e) {
            avisar(mensagemErro(e), 'erro');
            setExcluir(false);
          }
        }}
      />
    </Modal>
  );
}
