import { describe, expect, it } from 'vitest';
import { BARALHO, type Carta } from './cartas';
import { FORCA_COBERTA, comparar, forca, forcaDaJogada, manilhaDa, nivelDeManilha } from './forca';
import type { Variante } from './variante';

/** Uma variante de mentira com manilhas fixas, como o Mineiro: prova que a força recebe a variante. */
const FIXAS: Variante = { nome: 'fixas', manilhas: () => ['7o', 'Ae', '7c', '4p'], escada: [1, 3, 6, 9, 12] };

describe('manilhaDa: as 10 viras', () => {
  it.each([
    ['4c', '5'],
    ['5c', '6'],
    ['6c', '7'],
    ['7c', 'Q'],
    ['Qc', 'J'],
    ['Jc', 'K'],
    ['Kc', 'A'],
    ['Ac', '2'],
    ['2c', '3'],
    ['3c', '4'],
  ] as const)('vira %s → manilhas %s', (vira, posto) => {
    expect(manilhaDa(vira)).toBe(posto);
  });
});

describe('força', () => {
  const vira: Carta = 'Jo'; // manilhas: os K

  it('comum = índice do posto (4 = 0 … 3 = 9)', () => {
    expect(forca('4c', vira)).toBe(0);
    expect(forca('7p', vira)).toBe(3);
    expect(forca('Ae', vira)).toBe(7);
    expect(forca('3o', vira)).toBe(9);
  });

  it('manilha = 10 + naipe: ouros 10, espadas 11, copas 12, zap 13', () => {
    expect([forca('Ko', vira), forca('Ke', vira), forca('Kc', vira), forca('Kp', vira)]).toEqual([10, 11, 12, 13]);
  });

  it('zap > copas > espadas > ouros > o 3, a maior comum', () => {
    expect(comparar('Kp', 'Kc', vira)).toBe(1);
    expect(comparar('Kc', 'Ke', vira)).toBe(1);
    expect(comparar('Ke', 'Ko', vira)).toBe(1);
    expect(comparar('Ko', '3p', vira)).toBe(1);
    expect(comparar('3p', 'Ko', vira)).toBe(-1);
  });

  it('comuns de naipes diferentes empatam (melam)', () => {
    expect(comparar('3o', '3p', vira)).toBe(0);
    expect(comparar('Ac', 'Ae', vira)).toBe(0);
    expect(comparar('Jc', 'Jp', vira)).toBe(0); // a vira não faz o posto dela ser especial
  });

  it('o posto das manilhas só é manilha com a vira certa', () => {
    expect(forca('Kp', '5o')).toBe(6);
    expect(forca('Kp', 'Jc')).toBe(13);
  });

  it('nível de manilha: 0 a 3, ou null', () => {
    expect(nivelDeManilha('Ko', vira)).toBe(0);
    expect(nivelDeManilha('Kp', vira)).toBe(3);
    expect(nivelDeManilha('3p', vira)).toBeNull();
  });

  it('a maior de todas é sempre o zap; cada vira tem exatamente 4 manilhas', () => {
    for (const v of BARALHO) {
      const forcas = BARALHO.map((c) => forca(c, v));
      expect(Math.max(...forcas)).toBe(13);
      expect(forcas.filter((f) => f >= 10)).toHaveLength(4);
    }
  });
});

describe('carta coberta', () => {
  it('perde de qualquer carta aberta, até do 4', () => {
    expect(FORCA_COBERTA).toBe(-1);
    for (const carta of BARALHO) {
      expect(forcaDaJogada({ carta: 'Kp', coberta: true }, 'Jo')).toBeLessThan(forcaDaJogada({ carta, coberta: false }, 'Jo'));
    }
  });

  it('duas cobertas empatam, seja qual for a carta', () => {
    expect(forcaDaJogada({ carta: 'Kp', coberta: true }, 'Jo')).toBe(forcaDaJogada({ carta: '4o', coberta: true }, 'Jo'));
  });
});

describe('a força recebe a variante (base do Mineiro)', () => {
  it('manilhas fixas, da mais fraca à mais forte', () => {
    expect(nivelDeManilha('4p', '2c', FIXAS)).toBe(3);
    expect(forca('7o', '2c', FIXAS)).toBe(10);
    expect(forca('3o', '2c', FIXAS)).toBe(9);
    expect(comparar('4p', '7c', '2c', FIXAS)).toBe(1);
    expect(forcaDaJogada({ carta: 'Ae', coberta: false }, '2c', FIXAS)).toBe(11);
  });
});
