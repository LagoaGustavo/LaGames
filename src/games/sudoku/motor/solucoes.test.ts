import { describe, expect, it } from 'vitest';
import { contarPistas, estaCompleta, lerGrade, textoDaGrade } from './geometria';
import { contarSolucoes, resolver } from './solucoes';

/** Exemplo clássico do artigo "Sudoku" da Wikipédia (fácil). */
const WIKIPEDIA = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const WIKIPEDIA_SOLUCAO = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
/** O puzzle de Arto Inkala (2012), divulgado como "o mais difícil do mundo". */
const INKALA = '8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..';
const INKALA_SOLUCAO = '812753649943682175675491283154237896369845721287169534521974368438526917796318452';
/** Um puzzle de 17 pistas (o mínimo possível para solução única). */
const DEZESSETE = '.......1.4.........2...........5.4.7..8...3....1.9....3..4..2...5.1........8.6...';
/** Sob `npm run cobertura` (vitest.config.ts) a instrumentação deixa o motor mais lento. */
const COBERTURA = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.COBERTURA === '1';
const DEZESSETE_SOLUCAO = '693784512487512936125963874932651487568247391741398625319475268856129743274836159';

describe('contarSolucoes', () => {
  it('grade vazia tem 2 ou mais (para no limite)', () => {
    const vazia = new Int8Array(81);
    expect(contarSolucoes(vazia)).toBe(2);
    expect(contarSolucoes(vazia, 1)).toBe(1);
    expect(contarSolucoes(vazia, 5)).toBe(5);
  });

  it('Wikipédia: solução única', () => {
    expect(contarSolucoes(lerGrade(WIKIPEDIA))).toBe(1);
  });

  it('Inkala: solução única, e rápido', () => {
    const grade = lerGrade(INKALA);
    contarSolucoes(grade); // aquece o JIT
    const inicio = performance.now();
    expect(contarSolucoes(grade)).toBe(1);
    // Sob `npm run cobertura` a instrumentação pesa: o limite afrouxa só aí.
    expect(performance.now() - inicio).toBeLessThan(COBERTURA ? 500 : 100);
  });

  it('17 pistas: solução única', () => {
    const grade = lerGrade(DEZESSETE);
    expect(contarPistas(grade)).toBe(17);
    expect(contarSolucoes(grade)).toBe(1);
  });

  it('pistas em conflito dão 0', () => {
    const grade = lerGrade(WIKIPEDIA);
    grade[2] = 5; // dois 5 na primeira linha
    expect(contarSolucoes(grade)).toBe(0);
    const coluna = lerGrade(WIKIPEDIA);
    coluna[72] = 5; // 5 na coluna 0 de novo
    expect(contarSolucoes(coluna)).toBe(0);
  });

  it('sem conflito aparente mas sem saída dá 0', () => {
    // A célula 0 não pode ser nada: 1–8 na linha e o 9 na caixa (célula 20).
    const grade = lerGrade('.12345678' + '.'.repeat(9) + '..9' + '.'.repeat(60));
    expect(contarSolucoes(grade)).toBe(0);
  });

  it('com só 7 dígitos diferentes há 2 ou mais (os 2 que faltam se trocam)', () => {
    const grade = lerGrade(WIKIPEDIA_SOLUCAO);
    for (let i = 0; i < 81; i++) if (grade[i] === 8 || grade[i] === 9) grade[i] = 0;
    expect(contarSolucoes(grade)).toBe(2);
  });

  it('conta exatamente quando o limite sobra', () => {
    // Retângulo mortal: 4 células em 2 linhas, 2 colunas e 2 caixas, com 2 dígitos trocáveis.
    const grade = lerGrade(WIKIPEDIA_SOLUCAO);
    for (const i of acharRetanguloMortal(grade)) grade[i] = 0;
    expect(contarSolucoes(grade, 10)).toBe(2);
  });

  it('não muda a grade recebida e entrega a primeira solução em "saida"', () => {
    const grade = lerGrade(INKALA);
    const saida = new Int8Array(81);
    contarSolucoes(grade, 2, saida);
    expect(textoDaGrade(grade)).toBe(INKALA);
    expect(textoDaGrade(saida)).toBe(INKALA_SOLUCAO);
  });
});

describe('resolver', () => {
  it('devolve a solução única', () => {
    expect(textoDaGrade(resolver(lerGrade(WIKIPEDIA))!)).toBe(WIKIPEDIA_SOLUCAO);
    expect(textoDaGrade(resolver(lerGrade(INKALA))!)).toBe(INKALA_SOLUCAO);
    expect(textoDaGrade(resolver(lerGrade(DEZESSETE))!)).toBe(DEZESSETE_SOLUCAO);
  });

  it('a solução é válida e respeita as pistas', () => {
    const pistas = lerGrade(INKALA);
    const solucao = resolver(pistas)!;
    expect(estaCompleta(solucao)).toBe(true);
    for (let i = 0; i < 81; i++) if (pistas[i]) expect(solucao[i]).toBe(pistas[i]);
  });

  it('grade cheia e válida é a própria solução', () => {
    expect(textoDaGrade(resolver(lerGrade(WIKIPEDIA_SOLUCAO))!)).toBe(WIKIPEDIA_SOLUCAO);
  });

  it('null sem solução ou com mais de uma', () => {
    expect(resolver(new Int8Array(81))).toBeNull();
    const conflito = lerGrade(WIKIPEDIA);
    conflito[2] = 5;
    expect(resolver(conflito)).toBeNull();
  });
});

/** Acha 4 células (2 linhas × 2 colunas, em só 2 caixas) com os dígitos a b / b a. */
function acharRetanguloMortal(g: Int8Array): number[] {
  for (let l1 = 0; l1 < 9; l1++) {
    for (let l2 = l1 + 1; l2 < 9; l2++) {
      if (Math.floor(l1 / 3) !== Math.floor(l2 / 3)) continue; // mesma faixa de caixas
      for (let c1 = 0; c1 < 9; c1++) {
        for (let c2 = c1 + 1; c2 < 9; c2++) {
          if (Math.floor(c1 / 3) === Math.floor(c2 / 3)) continue; // caixas diferentes
          const a = g[l1 * 9 + c1];
          const b = g[l1 * 9 + c2];
          if (g[l2 * 9 + c1] === b && g[l2 * 9 + c2] === a) return [l1 * 9 + c1, l1 * 9 + c2, l2 * 9 + c1, l2 * 9 + c2];
        }
      }
    }
  }
  throw new Error('sem retângulo mortal nesta grade');
}
