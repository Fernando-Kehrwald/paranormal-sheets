import { Link } from 'react-router-dom';
import { Crown, DoorOpen, PlusCircle, UsersRound } from 'lucide-react';
import { useAtor } from '../ganchos/sessao';
import { useMesasComoMestre, useParticipacoes } from '../ganchos/dados';
import { CabecalhoPagina } from '../componentes/Layout';
import { CartaoMesaConteudo, CartaoMesaParticipante } from '../componentes/CartaoMesa';
import { Carregando, MensagemErro, TituloSecao, Vazio } from '../componentes/ui';

export function PaginaMesas() {
  const ator = useAtor();
  const mestre = useMesasComoMestre(ator.uid);
  const jogador = useParticipacoes(ator.uid);
  return (
    <div>
      <CabecalhoPagina
        sobretitulo="Campanhas"
        titulo="Mesas"
        descricao="Mesas que você conduz como mestre e mesas em que você joga."
        acoes={
          <>
            <Link to="/mesas/entrar" className="botao-secundario">
              <DoorOpen className="size-4" /> Entrar em uma mesa
            </Link>
            <Link to="/mesas/nova" className="botao-primario">
              <PlusCircle className="size-4" /> Criar mesa
            </Link>
          </>
        }
      />
      <section className="mb-8">
        <TituloSecao icone={<Crown />}>Como mestre</TituloSecao>
        {mestre.erro && <MensagemErro>{mestre.erro}</MensagemErro>}
        {mestre.carregando ? (
          <Carregando />
        ) : mestre.dados.length === 0 ? (
          <Vazio titulo="Nenhuma mesa criada" acao={<Link to="/mesas/nova" className="botao-primario">Criar mesa</Link>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mestre.dados.map((m) => (
              <CartaoMesaConteudo key={m.id} mesa={m} papel="mestre" />
            ))}
          </div>
        )}
      </section>
      <section>
        <TituloSecao icone={<UsersRound />}>Como jogador</TituloSecao>
        {jogador.erro && <MensagemErro>{jogador.erro}</MensagemErro>}
        {jogador.carregando ? (
          <Carregando />
        ) : jogador.dados.length === 0 ? (
          <Vazio titulo="Você ainda não entrou em nenhuma mesa" acao={<Link to="/mesas/entrar" className="botao-secundario">Usar código de convite</Link>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {jogador.dados.map((p) => (
              <CartaoMesaParticipante key={p.mesaId} mesaId={p.mesaId} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
