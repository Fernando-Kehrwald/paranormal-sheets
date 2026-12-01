import type { CamposEditaveis } from '../../dados/personagens';
import type { Dado } from '../../regras/dados';
import type { Personagem } from '../../tipos';

export interface PropsSecao {
  ficha: Personagem;
  alterar: (campos: CamposEditaveis) => void;
  editavel: boolean;
}

export interface PropsSecaoDados extends PropsSecao {
  /** Grava o dado escolhido (salvamento imediato, sincronizado em tempo real). */
  aoDefinirDado: (tipo: 'atributo' | 'pericia', id: string, dado: Dado) => void;
}

export const limitar = (v: number, min: number | null, max: number | null) => {
  let r = v;
  if (min !== null) r = Math.max(min, r);
  if (max !== null) r = Math.min(max, r);
  return r;
};
