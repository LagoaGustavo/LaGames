import { describe, expect, it } from 'vitest';
import { embaralhar, hash32, mulberry32 } from './aleatorio';

/** Calculada à parte, com o mulberry32 original em contas de 32 bits com sinal. */
const SEQUENCIA_DA_SEMENTE_1 = [2693262067, 11749833, 2265367787, 4213581821];

describe('mulberry32', () => {
  it('dá a sequência conhecida do algoritmo', () => {
    const sorteio = mulberry32(1);
    const inteiros = Array.from({ length: 4 }, () => sorteio() * 4294967296);
    expect(inteiros).toEqual(SEQUENCIA_DA_SEMENTE_1);
  });

  it('a mesma semente repete a sequência; outra semente não', () => {
    const dez = (semente: number) => {
      const sorteio = mulberry32(semente);
      return Array.from({ length: 10 }, sorteio);
    };
    expect(dez(77)).toEqual(dez(77));
    expect(dez(77)).not.toEqual(dez(78));
    expect(dez(-1)).toEqual(dez(4294967295)); // só os 32 bits contam
  });

  it('fica em [0, 1) e espalha bem', () => {
    const sorteio = mulberry32(2026);
    const caixas = new Array<number>(10).fill(0);
    for (let i = 0; i < 20_000; i++) {
      const v = sorteio();
      expect(v >= 0 && v < 1).toBe(true);
      caixas[Math.floor(v * 10)]++;
    }
    for (const quantos of caixas) expect(Math.abs(quantos - 2000)).toBeLessThan(250);
  });
});

describe('embaralhar', () => {
  it('mexe na própria lista, sem perder nem repetir nada', () => {
    const lista = Array.from({ length: 30 }, (_, i) => i);
    const volta = embaralhar(lista, mulberry32(5));
    expect(volta).toBe(lista);
    expect(lista).not.toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect([...lista].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i));
  });

  it('todas as ordens saem com a mesma chance', () => {
    const sorteio = mulberry32(9);
    const vezes = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const ordem = embaralhar(['a', 'b', 'c'], sorteio).join('');
      vezes.set(ordem, (vezes.get(ordem) ?? 0) + 1);
    }
    expect(vezes.size).toBe(6);
    for (const v of vezes.values()) expect(Math.abs(v - 1000)).toBeLessThan(150);
  });

  it('aceita lista vazia e de um item', () => {
    expect(embaralhar([], mulberry32(1))).toEqual([]);
    expect(embaralhar([7], mulberry32(1))).toEqual([7]);
  });
});

describe('hash32', () => {
  it('dá os valores publicados do FNV-1a', () => {
    expect(hash32('')).toBe(0x811c9dc5);
    expect(hash32('a')).toBe(0xe40c292c);
    expect(hash32('foobar')).toBe(0xbf9cf968);
  });

  it('recusa texto com acento', () => {
    expect(() => hash32('ação')).toThrow('ASCII');
  });
});
