import bruto from './op2-alpha.json';
import { normalizarModelo, type ModeloRegras } from './modelo';

/** Modelo publicado junto com o site (editável em src/regras/op2-alpha.json). */
export const MODELO_PADRAO: ModeloRegras = normalizarModelo(bruto, 'op2-alpha');
