import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { PASSOS_DA_FOLGA, aplicarPasso, avaliar, type Avaliacao } from './avaliador';
import { gerarGrade, tirarPistas } from './gerador';
import { UNIDADES, bit, lerGrade, textoDaGrade, type Grade } from './geometria';
import { resolver } from './solucoes';
import { TECNICAS, criarEstado, type Estado, type Passo } from './tecnicas';

/** Rodadas longas só à mão: SUDOKU_LONGO=1 npm test (o deploy roda só as curtas). */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SUDOKU_LONGO === '1';

/** Testes mais pesados: com a cobertura ligada (npm run cobertura) ficam ~5× mais lentos. */
const PESADO = { timeout: 30_000 };

const WIKIPEDIA = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const INKALA = '8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..';

/** Um puzzle como no jogo: uma semente só para a grade e para as pistas. */
function gerar(semente: number, simetria: boolean, alvo?: number) {
  const sorteio = mulberry32(semente);
  const solucao = gerarGrade(sorteio);
  return { solucao, pistas: tirarPistas(solucao, sorteio, { simetria, alvo }).pistas };
}

/** O estado está de acordo com a solução: números certos e o candidato certo sempre presente. */
function conferirEstado(estado: Estado, solucao: Grade) {
  for (let i = 0; i < 81; i++) {
    if (estado.valores[i]) {
      if (estado.valores[i] !== solucao[i]) throw new Error(`número errado na célula ${i}`);
    } else if (!(estado.candidatos[i] & bit(solucao[i]))) {
      throw new Error(`o candidato certo sumiu da célula ${i}`);
    }
  }
}

/** O passo não coloca número errado, não tira o candidato certo e só tira o que havia. */
function conferirPasso(passo: Passo, estado: Estado, solucao: Grade) {
  const onde = `${passo.tecnica} em ${textoDaGrade(estado.valores)}`;
  if (passo.colocar) {
    const { celula, digito } = passo.colocar;
    if (estado.valores[celula] || digito !== solucao[celula]) throw new Error(`colocou errado: ${onde}`);
  }
  for (const { celula, mascara } of passo.eliminar ?? []) {
    if (!mascara || (estado.candidatos[celula] & mascara) !== mascara) throw new Error(`eliminação vazia ou de fora: ${onde}`);
    if (mascara & bit(solucao[celula])) throw new Error(`eliminou o candidato certo: ${onde}`);
  }
  if (!passo.colocar && !passo.eliminar?.length) throw new Error(`passo sem efeito: ${onde}`);
  conferirExplicacao(passo, onde);
}

/** O Passo traz o que as dicas precisam: unidades, base e dígitos válidos e sem repetição. */
function conferirExplicacao(passo: Passo, onde: string) {
  const semRepetir = (v: number[]) => new Set(v).size === v.length;
  if (!passo.unidades.length || !passo.unidades.every((u) => u >= 0 && u < 27) || !semRepetir(passo.unidades)) {
    throw new Error(`unidades inválidas: ${onde}`);
  }
  if (!passo.base.every((i) => i >= 0 && i < 81) || !semRepetir(passo.base)) throw new Error(`base inválida: ${onde}`);
  if (passo.digitos <= 0 || passo.digitos > 0x1ff) throw new Error(`dígitos inválidos: ${onde}`);
  if (passo.colocar) {
    const { celula, digito } = passo.colocar;
    if (!(passo.digitos & bit(digito))) throw new Error(`o número colocado fora dos dígitos: ${onde}`);
    if (!passo.unidades.some((u) => UNIDADES[u].includes(celula))) throw new Error(`a célula fora das unidades: ${onde}`);
  }
  if (passo.eliminar && !semRepetir(passo.eliminar.map((x) => x.celula))) throw new Error(`eliminação repetida: ${onde}`);
}

/**
 * Modo conferência: a cada passo, o estado e o passo conferem com a solução.
 * Com `todas`, roda também TODAS as técnicas em cada estado: cada uma confere, e nenhuma
 * muda o estado.
 */
function conferir(pistas: Grade, solucao: Grade, todas = false): Avaliacao {
  const r = avaliar(pistas, {
    aoPassar: (passo, estado) => {
      conferirEstado(estado, solucao);
      conferirPasso(passo, estado, solucao);
      if (!todas) return;
      const antes = Uint16Array.from(estado.candidatos);
      for (const t of TECNICAS) {
        const outro = t.buscar(estado);
        if (outro) conferirPasso(outro, estado, solucao);
      }
      expect(estado.candidatos).toEqual(antes);
    },
  });
  return r;
}

describe('aplicarPasso', () => {
  it('colocar: põe o número, zera os candidatos dela e tira o número dos vizinhos', () => {
    const estado = criarEstado(new Int8Array(81));
    aplicarPasso(estado, { tecnica: 'unicoNu', nivel: 1, colocar: { celula: 0, digito: 5 }, unidades: [], base: [], digitos: bit(5) });
    expect(estado.valores[0]).toBe(5);
    expect(estado.candidatos[0]).toBe(0);
    expect(estado.vazias).toBe(80);
    expect(estado.candidatos[8] & bit(5)).toBe(0); // mesma linha
    expect(estado.candidatos[72] & bit(5)).toBe(0); // mesma coluna
    expect(estado.candidatos[20] & bit(5)).toBe(0); // mesma caixa
    expect(estado.candidatos[80] & bit(5)).toBe(bit(5)); // longe
  });

  it('eliminar: risca só as máscaras pedidas', () => {
    const estado = criarEstado(new Int8Array(81));
    aplicarPasso(estado, {
      tecnica: 'parNu',
      nivel: 3,
      eliminar: [{ celula: 3, mascara: bit(1) | bit(2) }, { celula: 70, mascara: bit(9) }],
      unidades: [],
      base: [],
      digitos: 0,
    });
    expect(estado.candidatos[3]).toBe(0x1ff & ~(bit(1) | bit(2)));
    expect(estado.candidatos[70]).toBe(0x1ff & ~bit(9));
    expect(estado.vazias).toBe(81);
  });
});

describe('avaliar', () => {
  it('Wikipédia: Fácil, só com únicos, sem mudar a grade', () => {
    const pistas = lerGrade(WIKIPEDIA);
    const r = conferir(pistas, resolver(pistas) as Grade);
    expect(textoDaGrade(pistas)).toBe(WIKIPEDIA.replace(/0/g, '.'));
    expect(r).toMatchObject({ resolvido: true, nivel: 1, passos: 51 });
    expect(TECNICAS.find((t) => t.id === r.teto)?.nivel).toBe(1);
  });

  it('Inkala: não fecha com as nossas técnicas (descartado)', () => {
    const r = conferir(lerGrade(INKALA), resolver(lerGrade(INKALA)) as Grade);
    expect(r.resolvido).toBe(false);
    expect(r.nivel).toBeNull();
  });

  it('grade cheia: resolvida, nível 1, nenhum passo', () => {
    expect(avaliar(gerarGrade(mulberry32(1)))).toEqual({
      resolvido: true,
      nivel: 1,
      teto: null,
      passos: 0,
      pontos: 0,
      folga: 0,
      usos: {},
    });
  });

  it('sem técnicas: não anda', () => {
    const r = avaliar(lerGrade(WIKIPEDIA), { tecnicas: [] });
    expect(r).toMatchObject({ resolvido: false, nivel: null, teto: null, passos: 0 });
    expect(r.folga).toBeGreaterThan(0);
  });

  it('pontos: soma por uso, com a primeira vez de cada técnica em dobro', () => {
    for (let s = 0; s < 20; s++) {
      const r = avaliar(gerar(s, false).pistas);
      let esperado = 0;
      for (const t of TECNICAS) {
        const vezes = r.usos[t.id] ?? 0;
        if (vezes) esperado += (vezes + 1) * t.pontos;
      }
      expect(r.pontos).toBe(esperado);
      expect(Object.values(r.usos).reduce((a, b) => a + b, 0)).toBe(r.passos);
    }
  });

  it('folga: a média de células com um único à vista, contando cada estado', () => {
    const solucao = gerarGrade(mulberry32(9));
    // duas vazias na linha 0, em caixas e colunas diferentes: 2 únicos, depois 1
    const duas = Int8Array.from(solucao);
    duas[0] = 0;
    duas[8] = 0;
    expect(avaliar(duas)).toMatchObject({ passos: 2, folga: 1.5 });
    expect(PASSOS_DA_FOLGA).toBe(25);
  });

  it('folga: os Fáceis têm bem mais jogadas simples à vista que os Especialistas, Mestres e descartados', () => {
    const faceis: number[] = [];
    const dificeis: number[] = [];
    for (let s = 0; s < 60; s++) {
      const r = avaliar(gerar(s, s % 2 === 0).pistas);
      if (r.nivel === 1) faceis.push(r.folga);
      else if (r.nivel === null || r.nivel >= 4) dificeis.push(r.folga);
    }
    const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(faceis.length).toBeGreaterThan(10);
    expect(dificeis.length).toBeGreaterThan(10);
    expect(media(faceis)).toBeGreaterThan(1.5 * media(dificeis));
  });

  it('o nível é o da técnica de maior nível usada, mesmo com a lista fora da ordem', PESADO, () => {
    const invertida = [...TECNICAS].reverse();
    let vistos = 0;
    for (let s = 0; s < 30; s++) {
      const r = avaliar(gerar(s, false).pistas, { tecnicas: invertida });
      if (!r.resolvido) continue;
      vistos++;
      const maior = Math.max(...TECNICAS.filter((t) => r.usos[t.id]).map((t) => t.nivel));
      expect(r.nivel).toBe(maior);
      expect(TECNICAS.find((t) => t.id === r.teto)?.nivel).toBe(maior);
    }
    expect(vistos).toBeGreaterThan(10);
  });

  it('mesmo puzzle, mesma avaliação', () => {
    const { pistas } = gerar(42, true);
    expect(avaliar(pistas)).toEqual(avaliar(pistas));
  });
});

describe('modo conferência', () => {
  it('300 puzzles: nenhum número errado, nenhum candidato certo eliminado', PESADO, () => {
    const tetos = new Set<string>();
    for (let s = 0; s < 300; s++) {
      const { solucao, pistas } = gerar(s, s % 2 === 0, s % 10 === 0 ? 36 : undefined);
      const r = conferir(pistas, solucao);
      tetos.add(r.resolvido ? (r.teto as string) : 'descartado');
    }
    // a amostra passa pelos 5 níveis e pelos descartados
    for (const id of ['unicoNu', 'travadoNaCaixa', 'parNu', 'xyWing', 'xyChain', 'descartado']) expect(tetos).toContain(id);
  });

  it('todas as técnicas em cada estado de 40 puzzles: cada achado confere e nada muda o estado', PESADO, () => {
    for (let s = 0; s < 40; s++) {
      const { solucao, pistas } = gerar(1000 + s, s % 2 === 0);
      conferir(pistas, solucao, true);
    }
  });

  it('erro de propósito: a conferência acusa', () => {
    const { solucao, pistas } = gerar(5, false);
    const errada = Int8Array.from(solucao);
    errada[0] = (solucao[0] % 9) + 1;
    expect(() => conferir(pistas, errada)).toThrow();
  });
});

describe.runIf(LONGO)('rodada longa (SUDOKU_LONGO=1)', () => {
  it('5.000 puzzles no modo conferência', { timeout: 600_000 }, () => {
    const contagem: Record<string, number> = {};
    for (let s = 0; s < 5000; s++) {
      const { solucao, pistas } = gerar(100_000 + s, s % 2 === 0);
      const r = conferir(pistas, solucao, s < 500);
      const chave = r.resolvido ? `${r.nivel} ${r.teto}` : 'descartado';
      contagem[chave] = (contagem[chave] ?? 0) + 1;
    }
    console.log('[avaliador] 5.000 puzzles conferidos, por teto:', JSON.stringify(contagem));
  });

  it('desempenho: tempo médio de avaliar um puzzle mínimo', { timeout: 120_000 }, () => {
    const N = 2000;
    const puzzles = Array.from({ length: N }, (_, s) => gerar(200_000 + s, s % 2 === 0).pistas);
    for (let s = 0; s < 100; s++) avaliar(puzzles[s]); // aquecimento do JIT
    const tempos: number[] = [];
    for (const pistas of puzzles) {
      const inicio = performance.now();
      avaliar(pistas);
      tempos.push(performance.now() - inicio);
    }
    tempos.sort((a, b) => a - b);
    const media = tempos.reduce((a, b) => a + b, 0) / N;
    const p = (q: number) => tempos[Math.min(N - 1, Math.floor(q * N))].toFixed(2);
    console.log(
      `[avaliador] ${N} puzzles mínimos: média ${media.toFixed(3)} ms | p50 ${p(0.5)} | p90 ${p(0.9)} | ` +
        `p99 ${p(0.99)} | máx ${tempos[N - 1].toFixed(2)}`,
    );
    // o protótipo mediu ~0,3–0,4 ms em média (bench-output.txt); a meta é até 2× isso
    expect(media).toBeLessThan(1);
  });
});
