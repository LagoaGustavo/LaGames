import { describe, expect, it } from 'vitest';
import { casasDe, codificarGrade, decodificarGrade, gradeValida, todasAsCasas, type Grade } from './grade';

const G: Grade = {
  colunas: 4,
  linhas: 3,
  palavras: [
    { p: 'maçã', x: 0, y: 0, v: false },
    { p: 'mel', x: 0, y: 0, v: true },
  ],
};

describe('grade', () => {
  it('as casas seguem a palavra, e o cruzamento conta uma vez', () => {
    expect(casasDe(G, G.palavras[1]).map((c) => c.i)).toEqual([0, 4, 8]);
    expect(todasAsCasas(G).map((c) => `${c.i}${c.letra}`)).toEqual(['0m', '1a', '2ç', '3ã', '4e', '8l']);
  });
  it('ida e volta em texto', () => {
    expect(codificarGrade(G)).toBe('4x3 maçã,0,0h mel,0,0v');
    expect(decodificarGrade(codificarGrade(G))).toEqual(G);
  });
  it('recusa o que não é cruzadinha', () => {
    const troca = (palavras: Grade['palavras']) => gradeValida({ ...G, palavras });
    expect(gradeValida(G)).toBe(true);
    expect(troca([G.palavras[0], { p: 'sol', x: 0, y: 0, v: true }])).toBe(false); // letra diferente
    expect(troca([G.palavras[0], { p: 'metro', x: 0, y: 0, v: true }])).toBe(false); // sai embaixo
    expect(troca([{ p: 'maçã', x: 2, y: 0, v: false }])).toBe(false); // sai do lado
    expect(troca([{ p: 'maçã', x: -1, y: 0, v: false }])).toBe(false);
    expect(troca([{ p: 'maçã', x: 0, y: -1, v: false }])).toBe(false);
    expect(troca([G.palavras[0], { p: 'sol', x: 0, y: 1, v: false }])).toBe(false); // encosta
  });
  it.each([null, 3, '', '4x3', 'maçã,0,0h', '4x3 maçã,0,0', '4x3 maçã,9,0h', '4x3 MAÇÃ,0,0h'])('não lê %j', (t) => {
    expect(decodificarGrade(t)).toBeNull();
  });
});
