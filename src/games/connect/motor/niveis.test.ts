import { describe, expect, it } from 'vitest';
import { MAXIMO_DE_CORES, MENOR_CAMINHO, TAMANHOS } from './geometria';
import { CRITERIOS, NIVEIS, PARES, niveisDe, nivelDaNota } from './niveis';

describe('níveis', () => {
  it('a nota cai no nível do estudo (seção 5.2)', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(nivelDaNota)).toEqual([1, 2, 3, 3, 4, 4, 4]);
  });

  it('nota fora da escala não tem nível', () => {
    expect(nivelDaNota(7)).toBeNull();
    expect(nivelDaNota(-1)).toBeNull();
  });

  it('as faixas são coladas: nenhuma nota no buraco nem em dois níveis', () => {
    for (let i = 1; i < NIVEIS.length; i++) expect(CRITERIOS[NIVEIS[i]].de).toBe(CRITERIOS[NIVEIS[i - 1]].ate + 1);
  });

  it('são 18 combinações: o 5×5 só tem os dois primeiros níveis', () => {
    expect(niveisDe(5)).toEqual([1, 2]);
    for (const n of [6, 7, 8, 9] as const) expect(niveisDe(n)).toEqual([1, 2, 3, 4]);
    expect(TAMANHOS.reduce((soma, n) => soma + niveisDe(n).length, 0)).toBe(18);
  });

  it('os pares de cada tamanho cabem no tabuleiro e nas cores', () => {
    for (const n of TAMANHOS) {
      const [minimo, maximo] = PARES[n];
      expect(minimo).toBeLessThanOrEqual(maximo);
      expect(maximo).toBeLessThanOrEqual(MAXIMO_DE_CORES);
      expect(maximo * MENOR_CAMINHO).toBeLessThanOrEqual(n * n);
    }
  });
});
