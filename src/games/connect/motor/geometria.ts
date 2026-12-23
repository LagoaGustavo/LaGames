/**
 * O tabuleiro n×n: casas numeradas da esquerda para a direita, de cima para baixo. Um caminho é a
 * lista das suas casas, em ordem; as pontas são as peças.
 */
export type Caminho = readonly number[];
export type Par = readonly [number, number];

/** O que o jogador recebe: o tamanho e onde estão as peças de cada cor. */
export interface Fase {
  n: number;
  pares: readonly Par[];
}

export type Tamanho = 5 | 6 | 7 | 8 | 9;
export const TAMANHOS: readonly Tamanho[] = [5, 6, 7, 8, 9];
export const MAXIMO_DE_CORES = 10;
/** O caminho mais curto que o gerador aceita. */
export const MENOR_CAMINHO = 3;

const guardadas = new Map<number, readonly (readonly number[])[]>();

/** As vizinhas de cada casa: cima, direita, baixo, esquerda. */
export function vizinhasDe(n: number): readonly (readonly number[])[] {
  const pronta = guardadas.get(n);
  if (pronta) return pronta;
  const todas: number[][] = [];
  for (let i = 0; i < n * n; i++) {
    const x = i % n;
    const v: number[] = [];
    if (i >= n) v.push(i - n);
    if (x < n - 1) v.push(i + 1);
    if (i < n * n - n) v.push(i + n);
    if (x > 0) v.push(i - 1);
    todas.push(v);
  }
  guardadas.set(n, todas);
  return todas;
}

export function saoVizinhas(n: number, a: number, b: number): boolean {
  const d = Math.abs(a - b);
  return d === n || (d === 1 && Math.floor(a / n) === Math.floor(b / n));
}

/** O caminho anda só entre casas vizinhas. */
export function continuo(n: number, c: Caminho): boolean {
  return c.every((casa, j) => j === 0 || saoVizinhas(n, c[j - 1], casa));
}

export function faseDe(n: number, solucao: readonly Caminho[]): Fase {
  return { n, pares: solucao.map((c) => [c[0], c[c.length - 1]] as const) };
}

/* ------------------------------------------------------------------ A solução em texto */

const LADOS = 'NLSO';

/**
 * A solução em poucas letras, para o save, a reserva e o quintal: "7:0LLS;12NNO" é um 7×7 com um
 * caminho que sai da casa 0 e anda Leste, Leste, Sul, e outro que sai da 12.
 */
export function codificar(n: number, solucao: readonly Caminho[]): string {
  const passo = (a: number, b: number) => LADOS[b === a - n ? 0 : b === a + 1 ? 1 : b === a + n ? 2 : 3];
  return `${n}:${solucao.map((c) => c[0] + c.slice(1).map((b, j) => passo(c[j], b)).join('')).join(';')}`;
}

/** Lê e confere: caminhos dentro do tabuleiro, sem cruzar e cobrindo tudo. Estragado: null. */
export function decodificar(texto: unknown): { n: Tamanho; solucao: number[][] } | null {
  if (typeof texto !== 'string' || !/^[5-9]:\d{1,2}[NLSO]+(;\d{1,2}[NLSO]+)*$/.test(texto)) return null;
  const n = Number(texto[0]) as Tamanho;
  const partes = texto.slice(2).split(';');
  if (partes.length > MAXIMO_DE_CORES) return null;
  const usadas = new Set<number>();
  const solucao: number[][] = [];
  for (const parte of partes) {
    let i = parseInt(parte, 10);
    if (i >= n * n) return null;
    const c = [i];
    for (const lado of parte.replace(/^\d+/, '')) {
      const j = i + [-n, 1, n, -1][LADOS.indexOf(lado)];
      if (j < 0 || j >= n * n || !saoVizinhas(n, i, j)) return null;
      c.push(j);
      i = j;
    }
    if (c.length < MENOR_CAMINHO) return null;
    for (const casa of c) {
      if (usadas.has(casa)) return null;
      usadas.add(casa);
    }
    solucao.push(c);
  }
  return usadas.size === n * n ? { n, solucao } : null;
}
