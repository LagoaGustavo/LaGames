import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { avaliar } from './avaliador';
import {
  TETO_DE_TENTATIVAS,
  buscaComSorteio,
  criarBusca,
  gerarGrade,
  gerarPuzzle,
  terminarBusca,
  tirarPistas,
  type Resultado,
} from './gerador';
import { contarPistas, estaCompleta, lerGrade, textoDaGrade, type Grade } from './geometria';
import { CRITERIOS, NIVEIS } from './niveis';
import { contarSolucoes } from './solucoes';
import type { Nivel } from './tecnicas';

/** Rodadas longas só à mão: SUDOKU_LONGO=1 npm test (o deploy roda só as curtas). */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SUDOKU_LONGO === '1';

/** Testes mais pesados: com a cobertura ligada (npm run cobertura) ficam ~5× mais lentos. */
const PESADO = { timeout: 30_000 };

/** Gera um puzzle com um sorteador para a grade e outro para as pistas, como no protótipo. */
function gerar(sementeGrade: number, sementePistas: number, simetria: boolean, alvo?: number) {
  const solucao = gerarGrade(mulberry32(sementeGrade));
  return { solucao, ...tirarPistas(solucao, mulberry32(sementePistas), { simetria, alvo }) };
}

/** Uma semente só para tudo, como vai ser no jogo. */
function gerarComUmaSemente(semente: number, simetria: boolean) {
  const sorteio = mulberry32(semente);
  const solucao = gerarGrade(sorteio);
  return { solucao, ...tirarPistas(solucao, sorteio, { simetria }) };
}

function confereSimetria(pistas: Grade) {
  for (let i = 0; i < 81; i++) expect(pistas[i] === 0).toBe(pistas[80 - i] === 0);
}

function confereCoerencia(pistas: Grade, solucao: Grade) {
  for (let i = 0; i < 81; i++) if (pistas[i]) expect(pistas[i]).toBe(solucao[i]);
}

/** Mínimo: tirar qualquer grupo (pista, ou par simétrico) abre uma segunda solução. */
function confereMinimo(pistas: Grade, simetria: boolean) {
  const g = Int8Array.from(pistas);
  for (let i = 0; i <= (simetria ? 40 : 80); i++) {
    if (!g[i]) continue;
    const grupo = simetria && i !== 40 ? [i, 80 - i] : [i];
    for (const k of grupo) g[k] = 0;
    expect(contarSolucoes(g)).toBe(2);
    for (const k of grupo) g[k] = pistas[k];
  }
}

describe('gerarGrade', () => {
  it('grade completa e válida', () => {
    for (let s = 1; s <= 50; s++) expect(estaCompleta(gerarGrade(mulberry32(s)))).toBe(true);
  });

  it('a mesma do protótipo para a mesma semente (congelada)', () => {
    expect(textoDaGrade(gerarGrade(mulberry32(7)))).toBe(
      '214536879385179264976248135452791683867354912193682457528413796631927548749865321',
    );
  });

  it('semente diferente, grade diferente', () => {
    const grades = new Set(Array.from({ length: 30 }, (_, s) => textoDaGrade(gerarGrade(mulberry32(s)))));
    expect(grades.size).toBe(30);
  });
});

describe('tirarPistas', () => {
  it('mesma semente, mesmo puzzle', () => {
    for (const simetria of [false, true]) {
      const a = gerar(7, 8, simetria);
      const b = gerar(7, 8, simetria);
      expect(textoDaGrade(a.pistas)).toBe(textoDaGrade(b.pistas));
      expect(a.checagens).toBe(b.checagens);
    }
  });

  it('os mesmos puzzles do protótipo (congelados)', () => {
    const casos: [number, number, boolean, number | undefined, string, number][] = [
      [7, 8, false, undefined, '..4..6..9.8.1.9..4.7...8.3.......68.8..3....21....2...5...1..9.6.....5...49.6....', 81],
      [7, 8, true, undefined, '.14.3.8.9..5..926......8.3..5...1.....7...9.....6...5..2.4......319..5..7.9.6.32.', 41],
      [2026, 1, true, undefined, '24........1.3.......6...491.2..45..6.5.....1.8..72..3.198...2.......3.6........85', 41],
      [2026, 2, false, undefined, '2......57...3.4.......57491..3....76.57..8.1.8.........9.5.624..7..8.............', 81],
      [99, 100, true, 36, '21.6.97383..8...42.68...5......7.1....39.84....6.2......7...35.68...4..14312.5.67', 26],
    ];
    for (const [sg, sp, simetria, alvo, texto, checagens] of casos) {
      const r = gerar(sg, sp, simetria, alvo);
      expect(textoDaGrade(r.pistas)).toBe(texto);
      expect(r.checagens).toBe(checagens);
    }
    const r = gerarComUmaSemente(123, true);
    expect(textoDaGrade(r.solucao)).toBe('537928416489613275612745398756432981893176542241589763368294157124857639975361824');
    expect(textoDaGrade(r.pistas)).toBe('..79.8.....9.1.27.........8.5..329...9.....4...158..6.3.........24.5.6.....3.18..');
  });

  it('não muda a solução recebida', () => {
    const solucao = gerarGrade(mulberry32(5));
    const antes = textoDaGrade(solucao);
    tirarPistas(solucao, mulberry32(6), { simetria: true });
    expect(textoDaGrade(solucao)).toBe(antes);
  });

  it('sem simetria: solução única, coerente e mínimo', () => {
    for (let s = 1; s <= 15; s++) {
      const { solucao, pistas } = gerarComUmaSemente(s, false);
      expect(contarSolucoes(pistas)).toBe(1);
      confereCoerencia(pistas, solucao);
      confereMinimo(pistas, false);
    }
  });

  it('com simetria: pistas[i] vazia ⇔ pistas[80 − i] vazia; única, coerente e mínimo por pares', () => {
    for (let s = 1; s <= 15; s++) {
      const { solucao, pistas } = gerarComUmaSemente(1000 + s, true);
      confereSimetria(pistas);
      expect(contarSolucoes(pistas)).toBe(1);
      confereCoerencia(pistas, solucao);
      confereMinimo(pistas, true);
    }
  });

  it('com alvo: para no alvo (ou 1 acima, pelos pares) e mantém a unicidade', () => {
    for (const alvo of [36, 38, 40]) {
      for (let s = 1; s <= 10; s++) {
        const { pistas } = gerar(s, 500 + s, true, alvo);
        const n = contarPistas(pistas);
        expect(n).toBeGreaterThanOrEqual(alvo);
        expect(n).toBeLessThanOrEqual(alvo + 1);
        confereSimetria(pistas);
        expect(contarSolucoes(pistas)).toBe(1);
      }
    }
    const { pistas } = gerar(3, 4, false, 45);
    expect(contarPistas(pistas)).toBe(45);
  });

  it('a mínima tem bem menos pistas que a de alvo', () => {
    const minimo = contarPistas(gerar(11, 12, true).pistas);
    expect(minimo).toBeLessThan(36);
    expect(minimo).toBeGreaterThanOrEqual(17);
  });
});

/**
 * Confere um puzzle pronto: solução completa, pistas coerentes, simétricas e de solução
 * única; o nível avaliado com TODAS as técnicas é o do resultado; Fácil de 36 a 40 pistas;
 * os outros mínimos por pares.
 */
function conferirResultado(r: Resultado, minimo = true) {
  const pistas = lerGrade(r.pistas);
  const solucao = lerGrade(r.solucao);
  expect(estaCompleta(solucao)).toBe(true);
  confereCoerencia(pistas, solucao);
  confereSimetria(pistas);
  expect(contarSolucoes(pistas)).toBe(1);
  const a = avaliar(pistas);
  expect(a.resolvido).toBe(true);
  expect(a.nivel).toBe(r.nivel);
  expect(a.teto).toBe(r.metricas.teto);
  const n = contarPistas(pistas);
  expect(r.metricas.pistas).toBe(n);
  expect(r.metricas.tentativas).toBeGreaterThanOrEqual(1);
  if (r.nivel === 1) {
    expect(n).toBeGreaterThanOrEqual(36);
    expect(n).toBeLessThanOrEqual(40);
  } else if (minimo) {
    confereMinimo(pistas, true);
  }
}

/** A semente de cada busca nos testes de nível. */
const sementeDe = (nivel: Nivel, k: number) => 300_000 + 1000 * nivel + k;

describe('criarBusca', () => {
  it('teto de 2.000 tentativas por nível', () => {
    expect(TETO_DE_TENTATIVAS).toBe(2000);
  });

  it('os 5 níveis saem para 20 sementes cada, com o nível pedido', PESADO, () => {
    for (const nivel of NIVEIS) {
      for (let k = 0; k < 20; k++) {
        const r = gerarPuzzle(nivel, sementeDe(nivel, k));
        expect(r.nivel).toBe(nivel);
        conferirResultado(r);
      }
    }
  });

  it('determinística: a mesma semente dá as mesmas tentativas e o mesmo puzzle', PESADO, () => {
    for (const nivel of NIVEIS) {
      const a = criarBusca(nivel, 42);
      const b = criarBusca(nivel, 42);
      let ra: Resultado | null = null;
      let rb: Resultado | null = null;
      while (!ra) {
        ra = a.tentar();
        rb = b.tentar();
        expect(rb).toEqual(ra);
      }
      expect(gerarPuzzle(nivel, 42)).toEqual(ra);
    }
  });

  it('o mesmo puzzle de sempre para a mesma semente (congelado)', PESADO, () => {
    const casos: [Nivel, number, string, number][] = [
      [1, 1, '..5639..1.672...4313.4.8...6..5.4.27.........39.8.7..6...3.5.1991...253.4..9167..', 1],
      [2, 1, '.9...5..151.64...9..4.1.57.....59.....8...7.....82.....37.9.6..1...72.388..1...5.', 4],
      [3, 1, '..1536....3...1.9.8..9....5273.9.................6.4787....5..3.8.2...4....7895..', 172],
      [4, 1, '......2..2.9.37......4..9.7..719..4.6.......3.4..761..8.3..9......64.5.9..4......', 9],
      [5, 1, '...5..9...9..6.5....3..9.84...67..32.4.....7.37..92...68.1..3....2.3..1...1..5...', 11],
    ];
    for (const [nivel, semente, pistas, tentativas] of casos) {
      const r = gerarPuzzle(nivel, semente);
      expect(r.pistas).toBe(pistas);
      expect(r.metricas.tentativas).toBe(tentativas);
    }
  });

  it('depois de achar, devolve sempre o mesmo resultado', () => {
    const busca = criarBusca(2, 9);
    const r = terminarBusca(busca);
    expect(busca.tentar()).toBe(r);
    expect(busca.tentar()).toBe(r);
  });

  it('semente diferente, puzzle diferente', () => {
    const puzzles = new Set(Array.from({ length: 10 }, (_, s) => gerarPuzzle(5, s).pistas));
    expect(puzzles.size).toBe(10);
  });

  it('buscaComSorteio com mulberry32(semente) é o mesmo que criarBusca', () => {
    expect(terminarBusca(buscaComSorteio(4, mulberry32(77)))).toEqual(gerarPuzzle(4, 77));
  });

  it('ao atingir o teto, continua no nível de baixo com a mesma sequência', PESADO, () => {
    // Com teto 1, a tentativa k é do nível max(1, pedido − k + 1).
    for (let s = 0; s < 15; s++) {
      const r = terminarBusca(criarBusca(5, s, 1));
      expect(r.nivel).toBe(Math.max(1, 6 - r.metricas.tentativas));
      conferirResultado(r);
    }
    // Teto 3 no Difícil: as 3 primeiras no Difícil, as 3 seguintes no Médio...
    const r = terminarBusca(criarBusca(3, 8, 3));
    expect(r.nivel).toBe(Math.max(1, 3 - Math.floor((r.metricas.tentativas - 1) / 3)));
  });

  it('no Fácil o teto não para a busca', () => {
    // Semente 217: a primeira tentativa do Fácil não serve.
    const busca = criarBusca(1, 217, 1);
    expect(busca.tentar()).toBeNull();
    const r = busca.tentar();
    expect(r?.nivel).toBe(1);
    expect(r?.metricas.tentativas).toBe(2);
    conferirResultado(r!);
  });

  it('o teto não muda nada enquanto não é atingido', PESADO, () => {
    for (const nivel of NIVEIS) {
      const r = gerarPuzzle(nivel, 5);
      expect(terminarBusca(criarBusca(nivel, 5, r.metricas.tentativas))).toEqual(r);
    }
  });

  it('o Fácil vai até 38 pistas (ou 39, pelos pares)', () => {
    for (let s = 0; s < 20; s++) {
      expect([38, 39]).toContain(gerarPuzzle(1, s).metricas.pistas);
    }
    expect(CRITERIOS[1].alvoDePistas).toBe(38);
  });
});

describe.runIf(LONGO)('rodada longa (SUDOKU_LONGO=1)', () => {
  it('os 5 níveis saem para 500 sementes cada; tempo de cada nível', { timeout: 600_000 }, () => {
    const N = 500;
    // aquecimento do JIT
    for (let s = 0; s < 30; s++) gerarPuzzle(((s % 5) + 1) as Nivel, s);
    for (const nivel of NIVEIS) {
      // Primeiro só gerar e medir; conferir no meio (expect, avaliar, contar soluções)
      // atrapalha o JIT e quase dobra os tempos medidos.
      const tempos: number[] = [];
      const resultados: Resultado[] = [];
      for (let k = 0; k < N; k++) {
        const inicio = performance.now();
        resultados.push(gerarPuzzle(nivel, 700_000 + 1000 * nivel + k));
        tempos.push(performance.now() - inicio);
      }
      let tentativas = 0;
      let maxTentativas = 0;
      resultados.forEach((r, k) => {
        expect(r.nivel).toBe(nivel);
        conferirResultado(r, k < 100);
        tentativas += r.metricas.tentativas;
        maxTentativas = Math.max(maxTentativas, r.metricas.tentativas);
      });
      tempos.sort((a, b) => a - b);
      const media = tempos.reduce((a, b) => a + b, 0) / N;
      const p = (q: number) => tempos[Math.min(N - 1, Math.floor(q * N))].toFixed(2);
      console.log(
        `[gerador] ${CRITERIOS[nivel].nome.padEnd(12)} ${N} buscas: média ${media.toFixed(2)} ms | p50 ${p(0.5)} | ` +
          `p90 ${p(0.9)} | p99 ${p(0.99)} | máx ${tempos[N - 1].toFixed(2)} | tentativas média ${(tentativas / N).toFixed(1)} (máx ${maxTentativas})`,
      );
    }
  });

  it('2.000 puzzles: únicos, coerentes e simétricos quando pedido', { timeout: 120_000 }, () => {
    for (let s = 0; s < 2000; s++) {
      const simetria = s % 2 === 0;
      const { solucao, pistas } = gerarComUmaSemente(50_000 + s, simetria);
      expect(estaCompleta(solucao)).toBe(true);
      expect(contarSolucoes(pistas)).toBe(1);
      confereCoerencia(pistas, solucao);
      if (simetria) confereSimetria(pistas);
      if (s < 200) confereMinimo(pistas, simetria);
    }
  });

  it('desempenho: tempo médio de gerar um puzzle mínimo', { timeout: 120_000 }, () => {
    const N = 1000;
    for (const simetria of [true, false]) {
      // aquecimento do JIT
      for (let s = 0; s < 50; s++) gerarComUmaSemente(s, simetria);
      const tempos: number[] = [];
      let pistasTotal = 0;
      let checagensTotal = 0;
      for (let s = 0; s < N; s++) {
        const inicio = performance.now();
        const r = gerarComUmaSemente(90_000 + s, simetria);
        tempos.push(performance.now() - inicio);
        pistasTotal += contarPistas(r.pistas);
        checagensTotal += r.checagens;
      }
      tempos.sort((a, b) => a - b);
      const media = tempos.reduce((a, b) => a + b, 0) / N;
      const p = (q: number) => tempos[Math.min(N - 1, Math.floor(q * N))].toFixed(2);
      console.log(
        `[gerador] ${simetria ? 'com' : 'sem'} simetria, ${N} puzzles mínimos: ` +
          `média ${media.toFixed(2)} ms | p50 ${p(0.5)} | p90 ${p(0.9)} | p99 ${p(0.99)} | máx ${tempos[N - 1].toFixed(2)} | ` +
          `pistas ${(pistasTotal / N).toFixed(1)} | checagens ${(checagensTotal / N).toFixed(1)}`,
      );
      expect(media).toBeLessThan(20);
    }
  });
});
