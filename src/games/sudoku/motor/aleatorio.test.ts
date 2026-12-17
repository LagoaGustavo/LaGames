import { describe, expect, it } from 'vitest';
import { embaralhar, hash32, mulberry32 } from './aleatorio';

describe('mulberry32', () => {
  it('dá a mesma sequência do protótipo (congelada)', () => {
    const sorteio = mulberry32(1);
    expect([sorteio(), sorteio(), sorteio()]).toEqual([0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  });

  it('mesma semente, mesma sequência; semente diferente, sequência diferente', () => {
    const a = mulberry32(2026);
    const b = mulberry32(2026);
    const c = mulberry32(2027);
    const sa = Array.from({ length: 50 }, a);
    expect(Array.from({ length: 50 }, b)).toEqual(sa);
    expect(Array.from({ length: 50 }, c)).not.toEqual(sa);
  });

  it('sempre em [0, 1), inclusive com sementes fora de 32 bits', () => {
    for (const semente of [0, -1, 2 ** 32, 2 ** 40 + 5, 0xffffffff]) {
      const sorteio = mulberry32(semente);
      for (let k = 0; k < 1000; k++) {
        const x = sorteio();
        expect(x >= 0 && x < 1).toBe(true);
      }
    }
    // a semente é lida em 32 bits: 2³² + 5 é a mesma que 5
    expect(mulberry32(2 ** 32 + 5)()).toBe(mulberry32(5)());
  });
});

describe('embaralhar', () => {
  it('dá a mesma ordem do protótipo (congelada)', () => {
    expect(embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9], mulberry32(42))).toEqual([8, 2, 7, 3, 1, 5, 9, 4, 6]);
  });

  it('embaralha no lugar, sem perder nem repetir ninguém', () => {
    const lista = Array.from({ length: 30 }, (_, i) => i);
    const volta = embaralhar(lista, mulberry32(9));
    expect(volta).toBe(lista);
    expect([...lista].sort((x, y) => x - y)).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect(lista).not.toEqual(Array.from({ length: 30 }, (_, i) => i));
  });

  it('listas de 0 e 1 item não sorteiam nada', () => {
    let chamadas = 0;
    const contar = () => {
      chamadas++;
      return 0.5;
    };
    expect(embaralhar([], contar)).toEqual([]);
    expect(embaralhar(['a'], contar)).toEqual(['a']);
    expect(chamadas).toBe(0);
  });
});

describe('hash32', () => {
  it('valores conhecidos do FNV-1a de 32 bits', () => {
    expect(hash32('')).toBe(0x811c9dc5);
    expect(hash32('a')).toBe(0xe40c292c);
    expect(hash32('foobar')).toBe(0xbf9cf968);
  });

  it('fica congelado para a semente do dia (mudar isto é mudar o ALGORITMO)', () => {
    expect(hash32('sudoku-diario:1:2026-01-05')).toBe(hash32('sudoku-diario:1:2026-01-05'));
    expect(hash32('sudoku-diario:1:2026-01-05')).not.toBe(hash32('sudoku-diario:1:2026-01-06'));
    expect(hash32('sudoku-diario:1:2026-01-05')).toBe(0x7624a4ca);
  });

  it('sempre um inteiro sem sinal de 32 bits', () => {
    for (let k = 0; k < 200; k++) {
      const h = hash32('texto ' + k);
      expect(Number.isInteger(h) && h >= 0 && h < 2 ** 32).toBe(true);
    }
  });

  it('recusa texto fora do ASCII', () => {
    expect(() => hash32('café')).toThrow('ASCII');
  });
});
