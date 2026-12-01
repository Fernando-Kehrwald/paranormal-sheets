import { describe, expect, it } from 'vitest';
import { converterFicha } from '../../src/regras/conversao';
import { dadoDaGraduacao, dadoDoNumero, periciaTreinada, rotuloDado } from '../../src/regras/dados';

describe('escala de dados', () => {
  it('rótulos e treinamento (treinada a partir do d6)', () => {
    expect(rotuloDado('d8', 'pericia')).toBe('d8 · Especialista');
    expect(rotuloDado('d12', 'atributo')).toBe('d12 · Ápice humano');
    expect(['d4', 'd6', 'd8', 'd10', 'd12'].map((d) => periciaTreinada(d as never))).toEqual([false, true, true, true, true]);
    expect(periciaTreinada(null)).toBe(false);
  });

  it('correspondências confirmadas', () => {
    expect([4, 6, 8, 10, 12].map(dadoDoNumero)).toEqual(['d4', 'd6', 'd8', 'd10', 'd12']);
    expect([0, 1, 5, 7, 20, 8.5, '8'].map(dadoDoNumero)).toEqual([null, null, null, null, null, null, null]);
    expect(dadoDaGraduacao('Grão-mestre')).toBe('d12');
    expect(dadoDaGraduacao('grao mestre')).toBe('d12');
    expect(dadoDaGraduacao('TREINADO')).toBe('d6');
    expect(dadoDaGraduacao('D10')).toBe('d10');
    expect(dadoDaGraduacao('Veterano')).toBeNull();
  });
});

describe('conversão de fichas antigas', () => {
  const graus = [
    { id: 'g0', nome: 'Destreinado', valor: 0 },
    { id: 'g1', nome: 'Treinado', valor: 6 },
    { id: 'g2', nome: 'Treinado', valor: 5 },
    { id: 'g3', nome: 'Nível 1', valor: 10 },
    { id: 'g4', nome: 'Nível 2', valor: 3 },
    { id: 'g5', nome: 'Treinado', valor: 8 },
  ];

  it('atributos: converte 4/6/8/10/12, preserva e sinaliza o resto', () => {
    const r = converterFicha({
      atributos: [
        { id: 'a', nome: 'A', sigla: 'A', valor: 6 },
        { id: 'b', nome: 'B', sigla: 'B', valor: 0 },
        { id: 'c', nome: 'C', sigla: 'C', valor: 12 },
        { id: 'd', nome: 'D', sigla: 'D' },
      ],
    });
    expect(r.dadosAtributos).toEqual({ a: 'd6', c: 'd12' });
    expect(r.atributos[1]).toEqual({ id: 'b', nome: 'B', sigla: 'B', valorAnterior: 'Valor 0', revisar: true });
    expect(r.atributos[3]).toEqual({ id: 'd', nome: 'D', sigla: 'D' });
    expect(r.precisaMigrar).toBe(true);
  });

  it('perícias: converte só quando todas as fontes concordam', () => {
    const r = converterFicha({
      regras: { graus },
      pericias: [
        { id: 'p1', nome: '1', atributoId: 'a', grauId: 'g1', valor: null }, // nome d6 + valor 6 → d6
        { id: 'p2', nome: '2', atributoId: 'a', grauId: 'g2', valor: null }, // nome "Treinado" → d6 (o 5 é bônus do modelo antigo)
        { id: 'p3', nome: '3', atributoId: 'a', grauId: 'g3', valor: null }, // só valor 10 → d10
        { id: 'p4', nome: '4', atributoId: 'a', grauId: 'g4', valor: null }, // nada corresponde → revisar
        { id: 'p5', nome: '5', atributoId: 'a', grauId: '', valor: 8 }, // valor 8 → d8
        { id: 'p6', nome: '6', atributoId: 'a', grauId: 'g1', valor: 8 }, // d6 x d8 → conflito → revisar
        { id: 'p7', nome: '7', atributoId: 'a', grauId: '', valor: null }, // nada a converter
        { id: 'p8', nome: '8', atributoId: 'a', grauId: 'sumiu', valor: null }, // graduação inexistente → revisar
        { id: 'p9', nome: '9', atributoId: 'a', grauId: 'g0', valor: null }, // "Destreinado" → d4
        { id: 'p10', nome: '10', atributoId: 'a', grauId: 'g5', valor: null }, // nome d6 x valor 8 → conflito → revisar
      ],
    });
    expect(r.dadosPericias).toEqual({ p1: 'd6', p2: 'd6', p3: 'd10', p5: 'd8', p9: 'd4' });
    const revisar = r.pericias.filter((p) => p.revisar).map((p) => p.id);
    expect(revisar).toEqual(['p4', 'p6', 'p8', 'p10']);
    expect(r.pericias.find((p) => p.id === 'p6')?.valorAnterior).toBe('Graduação Treinado (6) · Valor 8');
    expect(r.pericias.find((p) => p.id === 'p7')).toEqual({ id: 'p7', nome: '7', atributoId: 'a' });
  });

  it('não reconverte nem sobrescreve dados já escolhidos', () => {
    const r = converterFicha({
      atributos: [{ id: 'a', nome: 'A', sigla: 'A', valor: 4 }],
      dadosAtributos: { a: 'd10', lixo: 'd20' },
      pericias: [{ id: 'p', nome: 'P', atributoId: 'a', revisar: true, valorAnterior: 'Valor 3' }],
      dadosPericias: {},
    });
    expect(r.dadosAtributos).toEqual({ a: 'd10' });
    expect(r.pericias[0]).toEqual({ id: 'p', nome: 'P', atributoId: 'a', revisar: true, valorAnterior: 'Valor 3' });
  });

  it('ficha no formato novo não precisa de migração', () => {
    const r = converterFicha({
      atributos: [{ id: 'a', nome: 'A', sigla: 'A' }],
      pericias: [{ id: 'p', nome: 'P', atributoId: 'a' }],
      dadosAtributos: { a: 'd8' },
      dadosPericias: { p: 'd4' },
      regras: { modeloNome: 'X', perfis: [] },
    });
    expect(r.precisaMigrar).toBe(false);
  });
});
