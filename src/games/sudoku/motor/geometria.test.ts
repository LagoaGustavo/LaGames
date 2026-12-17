import { describe, expect, it } from 'vitest';
import {
  CAIXA,
  COLUNA,
  LINHA,
  TODOS,
  UNIDADES,
  VIZINHOS,
  bit,
  contarBits,
  contarPistas,
  digitoDoBit,
  digitosDe,
  ehConsistente,
  estaCompleta,
  lerGrade,
  saoVizinhos,
  textoDaGrade,
  unidadesDe,
} from './geometria';

const WIKIPEDIA = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const WIKIPEDIA_SOLUCAO = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

describe('células e unidades', () => {
  it('linha, coluna e caixa de cada célula', () => {
    expect([LINHA[0], COLUNA[0], CAIXA[0]]).toEqual([0, 0, 0]);
    expect([LINHA[40], COLUNA[40], CAIXA[40]]).toEqual([4, 4, 4]);
    expect([LINHA[80], COLUNA[80], CAIXA[80]]).toEqual([8, 8, 8]);
    expect([LINHA[23], COLUNA[23], CAIXA[23]]).toEqual([2, 5, 1]);
    expect([LINHA[57], COLUNA[57], CAIXA[57]]).toEqual([6, 3, 7]);
  });

  it('27 unidades de 9 células distintas; cada célula está em exatamente 3', () => {
    expect(UNIDADES).toHaveLength(27);
    const vezes = new Array(81).fill(0);
    for (const unidade of UNIDADES) {
      expect(new Set(unidade).size).toBe(9);
      for (const i of unidade) vezes[i]++;
    }
    expect(vezes.every((n) => n === 3)).toBe(true);
  });

  it('0–8 são linhas, 9–17 colunas, 18–26 caixas', () => {
    for (let u = 0; u < 9; u++) {
      expect(UNIDADES[u].every((i) => LINHA[i] === u)).toBe(true);
      expect(UNIDADES[9 + u].every((i) => COLUNA[i] === u)).toBe(true);
      expect(UNIDADES[18 + u].every((i) => CAIXA[i] === u)).toBe(true);
    }
    expect(UNIDADES[18 + 4]).toEqual([30, 31, 32, 39, 40, 41, 48, 49, 50]);
  });

  it('unidadesDe dá as 3 unidades que contêm a célula', () => {
    for (let i = 0; i < 81; i++) {
      const doTeste = UNIDADES.flatMap((u, k) => (u.includes(i) ? [k] : []));
      expect(unidadesDe(i)).toEqual(doTeste);
    }
  });
});

describe('vizinhos', () => {
  it('todas as células têm 20 vizinhos, sem ela mesma', () => {
    for (let i = 0; i < 81; i++) {
      expect(VIZINHOS[i]).toHaveLength(20);
      expect(new Set(VIZINHOS[i]).size).toBe(20);
      expect(VIZINHOS[i]).not.toContain(i);
    }
  });

  it('vizinho é quem divide linha, coluna ou caixa, e a relação é simétrica', () => {
    for (let a = 0; a < 81; a++) {
      for (let b = 0; b < 81; b++) {
        const esperado = a !== b && (LINHA[a] === LINHA[b] || COLUNA[a] === COLUNA[b] || CAIXA[a] === CAIXA[b]);
        expect(saoVizinhos(a, b)).toBe(esperado);
        expect(VIZINHOS[a].includes(b)).toBe(esperado);
      }
    }
  });
});

describe('máscaras', () => {
  it('bit, digitoDoBit e digitosDe se completam', () => {
    for (let d = 1; d <= 9; d++) {
      expect(digitoDoBit(bit(d))).toBe(d);
      expect(digitosDe(bit(d))).toEqual([d]);
    }
    expect(digitosDe(TODOS)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(digitosDe(0)).toEqual([]);
    expect(digitosDe(bit(2) | bit(7) | bit(9))).toEqual([2, 7, 9]);
  });

  it('contarBits de 0 a 511', () => {
    for (let m = 0; m < 512; m++) expect(contarBits(m)).toBe(digitosDe(m).length);
    expect(contarBits(TODOS)).toBe(9);
  });
});

describe('texto ↔ grade', () => {
  it('ida e volta', () => {
    expect(textoDaGrade(lerGrade(WIKIPEDIA))).toBe(WIKIPEDIA);
    expect(textoDaGrade(lerGrade(WIKIPEDIA_SOLUCAO))).toBe(WIKIPEDIA_SOLUCAO);
    expect(textoDaGrade(new Int8Array(81))).toBe('.'.repeat(81));
  });

  it('aceita 0 como vazio e ignora espaços e quebras de linha', () => {
    const comZeros = WIKIPEDIA.replace(/\./g, '0');
    const emLinhas = WIKIPEDIA.match(/.{9}/g)!.join('\n  ');
    expect(textoDaGrade(lerGrade(comZeros))).toBe(WIKIPEDIA);
    expect(textoDaGrade(lerGrade(emLinhas))).toBe(WIKIPEDIA);
  });

  it('a grade lida tem os valores certos', () => {
    const g = lerGrade(WIKIPEDIA);
    expect(g).toBeInstanceOf(Int8Array);
    expect([g[0], g[1], g[2], g[80]]).toEqual([5, 3, 0, 9]);
  });

  it('recusa tamanho errado e caracteres estranhos', () => {
    expect(() => lerGrade('123')).toThrow('81 caracteres');
    expect(() => lerGrade(WIKIPEDIA + '1')).toThrow('81 caracteres');
    expect(() => lerGrade('x' + WIKIPEDIA.slice(1))).toThrow('inválido');
  });
});

describe('conferências', () => {
  it('ehConsistente acha repetição em linha, coluna e caixa', () => {
    expect(ehConsistente(lerGrade(WIKIPEDIA))).toBe(true);
    expect(ehConsistente(new Int8Array(81))).toBe(true);
    const repetir = (a: number, b: number) => {
      const g = new Int8Array(81);
      g[a] = 4;
      g[b] = 4;
      return ehConsistente(g);
    };
    expect(repetir(0, 8)).toBe(false); // linha
    expect(repetir(0, 72)).toBe(false); // coluna
    expect(repetir(0, 20)).toBe(false); // caixa
    expect(repetir(0, 31)).toBe(true); // não se enxergam
  });

  it('valor fora de 0–9 ou tamanho errado nunca é consistente', () => {
    // Uma linha com 1–8 e um 10 não repete bit nenhum: só a faixa de valores pega.
    const g = lerGrade(WIKIPEDIA_SOLUCAO);
    const fora = Int8Array.from(g);
    fora[0] = 10;
    expect(ehConsistente(fora)).toBe(false);
    expect(estaCompleta(fora)).toBe(false);
    const negativo = new Int8Array(81);
    negativo[40] = -1;
    expect(ehConsistente(negativo)).toBe(false);
    expect(ehConsistente(new Int8Array(80))).toBe(false);
  });

  it('estaCompleta só com a grade cheia e sem repetição', () => {
    expect(estaCompleta(lerGrade(WIKIPEDIA_SOLUCAO))).toBe(true);
    expect(estaCompleta(lerGrade(WIKIPEDIA))).toBe(false);
    const trocada = lerGrade(WIKIPEDIA_SOLUCAO);
    [trocada[0], trocada[1]] = [trocada[1], trocada[0]];
    expect(estaCompleta(trocada)).toBe(false);
  });

  it('contarPistas', () => {
    expect(contarPistas(lerGrade(WIKIPEDIA))).toBe(30);
    expect(contarPistas(lerGrade(WIKIPEDIA_SOLUCAO))).toBe(81);
    expect(contarPistas(new Int8Array(81))).toBe(0);
  });
});
