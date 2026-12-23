import { describe, expect, it } from 'vitest';
import { ATALHOS, MAIOR_META, MENOR_META, META_PADRAO, metaDigitada, metaValida } from './meta';

describe('a meta', () => {
  it('de 1 a 50, só inteiros; o padrão e os atalhos cabem', () => {
    expect([MENOR_META, MAIOR_META, META_PADRAO, 7, ...ATALHOS].every(metaValida)).toBe(true);
    for (const ruim of [0, 51, -5, 2.5, NaN, Infinity, '5', null, undefined, [5]]) expect(metaValida(ruim)).toBe(false);
  });

  it('digitada: ignora o que não é algarismo e para no teto; vazia ou zero, ainda não é meta', () => {
    expect(['7', '07', ' 12 ', '5a', '50', '51', '99', '1e9'].map(metaDigitada)).toEqual([7, 7, 12, 5, 50, 50, 50, 19]);
    expect(['', '0', '00', '-', 'dez'].map(metaDigitada)).toEqual([null, null, null, null, null]);
  });
});
