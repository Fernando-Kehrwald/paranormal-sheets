import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAtor } from '../ganchos/sessao';
import { useMesa } from '../ganchos/dados';
import { FichaCompleta } from '../componentes/ficha/Ficha';
import { Carregando } from '../componentes/ui';

/** Ficha aberta no contexto de uma mesa (o mestre ganha os controles). */
export function PaginaFichaNaMesa() {
  const { mesaId = '', pid = '' } = useParams();
  const ator = useAtor();
  const mesa = useMesa(mesaId);
  return (
    <div>
      <Link to={`/mesas/${mesaId}`} className="botao-fantasma mb-3">
        <ArrowLeft className="size-4" /> {mesa.dados ? `Voltar para ${mesa.dados.nome}` : 'Voltar para a mesa'}
      </Link>
      {mesa.carregando ? <Carregando /> : <FichaCompleta key={pid} pid={pid} ator={ator} mesa={mesa.dados} />}
    </div>
  );
}
