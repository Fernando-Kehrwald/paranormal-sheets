import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2, LogOut, Save } from 'lucide-react';
import { useSessao } from '../ganchos/sessao';
import { mensagemErro } from '../dados/erros';
import { formatarData } from '../lib/formato';
import { CabecalhoPagina } from '../componentes/Layout';
import { Campo, Cartao, MensagemErro, useAvisos } from '../componentes/ui';

export function PaginaPerfil() {
  const { usuario, nome, alterarNome, recuperarSenha, sair } = useSessao();
  const [novoNome, setNovoNome] = useState(nome);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const avisar = useAvisos();
  const navegar = useNavigate();

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!novoNome.trim()) return setErro('O nome não pode ficar vazio.');
    setOcupado(true);
    try {
      await alterarNome(novoNome);
      avisar('Nome atualizado. Ele vale para novas entradas em mesas e novos registros de histórico.', 'sucesso');
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <CabecalhoPagina sobretitulo="Conta" titulo="Perfil do agente" descricao="Seus dados de acesso. As fichas ficam salvas na conta e abrem em qualquer dispositivo." />
      <Cartao documento className="p-5 sm:p-7">
        <form onSubmit={salvar} className="flex flex-col gap-4">
          <Campo rotulo="Nome exibido">{(id) => <input id={id} className="campo" value={novoNome} maxLength={80} onChange={(e) => setNovoNome(e.target.value)} />}</Campo>
          <Campo rotulo="E-mail">{(id) => <input id={id} className="campo" value={usuario?.email ?? ''} disabled />}</Campo>
          <p className="text-xs text-apagado">Conta criada em {formatarData(usuario?.metadata.creationTime ? new Date(usuario.metadata.creationTime) : null)}.</p>
          {erro && <MensagemErro>{erro}</MensagemErro>}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="botao-secundario"
              onClick={async () => {
                try {
                  if (usuario?.email) await recuperarSenha(usuario.email);
                  avisar('Enviamos um link para redefinir sua senha.', 'sucesso');
                } catch (err) {
                  avisar(mensagemErro(err), 'erro');
                }
              }}
            >
              <KeyRound className="size-4" /> Redefinir senha
            </button>
            <button type="submit" className="botao-primario" disabled={ocupado}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Salvar
            </button>
          </div>
        </form>
      </Cartao>
      <button
        className="botao-perigo mt-5 w-full"
        onClick={async () => {
          await sair();
          navegar('/entrar');
        }}
      >
        <LogOut className="size-4" /> Sair da conta
      </button>
    </div>
  );
}
