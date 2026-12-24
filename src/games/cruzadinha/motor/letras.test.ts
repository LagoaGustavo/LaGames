import { describe, expect, it } from 'vitest';
import { cabe, chave, irmas, mascara } from './letras';
import { criarSorteio, hash32 } from './sorteio';

describe('letras', () => {
  it('a chave tira acento e cedilha', () => {
    expect(['maçã', 'NÔMADE', 'às', 'pôr', 'pinguim'].map(chave)).toEqual(['maca', 'nomade', 'as', 'por', 'pinguim']);
  });
  it('cabe conta as letras repetidas', () => {
    expect(cabe('arara', 'aaarr')).toBe(true);
    expect(cabe('arara', 'aabrr')).toBe(false);
    expect(cabe('sol', 'loas')).toBe(true);
    expect(cabe('sola', 'los')).toBe(false);
  });
  it('a máscara tem um bit por letra', () => {
    expect(mascara('abca')).toBe(0b111);
    expect(mascara('z')).toBe(1 << 25);
  });
  it.each([
    ['menino', 'menina'],
    ['fala', 'falar'],
    ['canto', 'cantor'],
    ['casa', 'casas'],
    ['cante', 'cantar'],
    ['irmã', 'irmão'],
    ['espião', 'espiã'],
    ['patrão', 'patroa'],
    ['leoa', 'leão'],
    ['avó', 'avô'],
  ])('%s e %s são irmãs, nas duas ordens', (a, b) => {
    expect(irmas(a, b)).toBe(true);
    expect(irmas(b, a)).toBe(true);
  });
  it.each([
    ['sala', 'salão'],
    ['raça', 'ração'],
    ['sol', 'sal'],
    ['mar', 'amar'],
    ['pião', 'pia'],
    ['coroa', 'coração'],
    ['patrão', 'canoa'],
    ['casa', 'casaco'],
  ])('%s e %s podem cair juntas', (a, b) => {
    expect(irmas(a, b)).toBe(false);
    expect(irmas(b, a)).toBe(false);
  });
});

describe('sorteio', () => {
  it('a mesma semente dá a mesma sequência, e outra semente dá outra', () => {
    const cem = (s: number) => {
      const r = criarSorteio(s);
      return Array.from({ length: 100 }, () => r.ate(1000)).join();
    };
    expect(cem(7)).toBe(cem(7));
    expect(cem(7)).not.toBe(cem(8));
  });
  it('números fixos: mudar o sorteio muda todos os dias', () => {
    const r = criarSorteio(2026);
    expect([r.ate(1000), r.ate(1000), r.ate(1000), r.ate(1000)]).toMatchInlineSnapshot(`
      [
        175,
        858,
        622,
        836,
      ]
    `);
    expect(hash32('ciranda')).toMatchInlineSnapshot(`768569545`);
  });
  it('embaralhar não perde nem repete', () => {
    const lista = Array.from({ length: 50 }, (_, i) => i);
    const nova = criarSorteio(3).embaralhar([...lista]);
    expect(nova).not.toEqual(lista);
    expect([...nova].sort((a, b) => a - b)).toEqual(lista);
  });
});
