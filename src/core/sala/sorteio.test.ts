import { describe, expect, it } from 'vitest';
import { aleatorioSeguro, criarAleatorioSeguro } from './sorteio';

/** Um `preencher` falso: enche o lote com o que `gerar` der para cada posição e conta as chamadas. */
function preencherFalso(gerar: (i: number) => number) {
  const falso = {
    chamadas: 0,
    preencher(lote: Uint32Array) {
      falso.chamadas++;
      for (let i = 0; i < lote.length; i++) lote[i] = gerar(i);
    },
  };
  return falso;
}

function sortear(aleatorio: () => number, quantos: number): number[] {
  return Array.from({ length: quantos }, () => aleatorio());
}

describe('criarAleatorioSeguro', () => {
  it('com o lote todo 0, dá 0', () => {
    const falso = preencherFalso(() => 0);
    const aleatorio = criarAleatorioSeguro(falso.preencher);
    expect(sortear(aleatorio, 300).every((x) => x === 0)).toBe(true);
  });

  it('com o lote todo 0xFFFFFFFF, fica abaixo de 1 (o maior número possível)', () => {
    const falso = preencherFalso(() => 0xffffffff);
    const aleatorio = criarAleatorioSeguro(falso.preencher);
    const numeros = sortear(aleatorio, 300);
    expect(numeros.every((x) => x < 1)).toBe(true);
    expect(numeros[0]).toBe((2 ** 53 - 1) / 2 ** 53);
  });

  it('junta 27 bits do primeiro Uint32 e 26 do segundo', () => {
    // a = 1 << 5 (sobra 1 depois do >>> 5); b = 1 << 6 (sobra 1 depois do >>> 6).
    const falso = preencherFalso((i) => (i % 2 === 0 ? 1 << 5 : 1 << 6));
    const aleatorio = criarAleatorioSeguro(falso.preencher);
    expect(aleatorio()).toBe((2 ** 26 + 1) / 2 ** 53);
  });

  it('sempre em [0, 1) com valores quaisquer no lote', () => {
    let semente = 12345;
    const falso = preencherFalso(() => {
      semente = (Math.imul(semente, 1103515245) + 12345) >>> 0; // pseudoaleatório só para o teste
      return semente;
    });
    const aleatorio = criarAleatorioSeguro(falso.preencher);
    expect(sortear(aleatorio, 5_000).every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('enche o lote só quando acaba: 1 chamada até o 128º número, 2 no 129º', () => {
    const falso = preencherFalso(() => 7);
    const aleatorio = criarAleatorioSeguro(falso.preencher);
    expect(falso.chamadas).toBe(0); // nada é sorteado antes de pedirem um número
    aleatorio();
    expect(falso.chamadas).toBe(1);
    sortear(aleatorio, 127); // 128 números no total
    expect(falso.chamadas).toBe(1);
    aleatorio(); // 129º
    expect(falso.chamadas).toBe(2);
  });

  it('cada instância guarda o seu lote', () => {
    const primeiro = preencherFalso(() => 0);
    const segundo = preencherFalso(() => 0);
    const a = criarAleatorioSeguro(primeiro.preencher);
    const b = criarAleatorioSeguro(segundo.preencher);
    sortear(a, 129);
    b();
    expect([primeiro.chamadas, segundo.chamadas]).toEqual([2, 1]);
  });
});

describe('aleatorioSeguro', () => {
  it('usa o crypto de verdade: números em [0, 1), diferentes entre si', () => {
    const numeros = sortear(aleatorioSeguro, 1_000);
    expect(numeros.every((x) => typeof x === 'number' && x >= 0 && x < 1)).toBe(true);
    expect(new Set(numeros).size).toBe(numeros.length);
  });
});
