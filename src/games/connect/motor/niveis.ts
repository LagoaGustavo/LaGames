/**
 * Os 4 níveis: quantos trechos é preciso imaginar, a partir de uma suposição, até ela dar errado
 * (estudo, seção 5). Tamanho e nível são separados; o 5×5 só tem os dois primeiros.
 *
 * ALGORITMO: subir a cada mudança que altere as fases de uma mesma semente. O desafio de um dia
 * precisa ser igual em todos os celulares; o teste "foto" acusa a mudança.
 */
import type { Tamanho } from './geometria';

export const ALGORITMO = 1;

export type Nivel = 1 | 2 | 3 | 4;
export const NIVEIS: readonly Nivel[] = [1, 2, 3, 4];

export interface Criterio {
  nome: string;
  /** Trechos imaginados: do mínimo ao máximo, os dois inclusive. */
  de: number;
  ate: number;
}

export const CRITERIOS: Readonly<Record<Nivel, Criterio>> = {
  1: { nome: 'Fácil', de: 0, ate: 0 },
  2: { nome: 'Médio', de: 1, ate: 1 },
  3: { nome: 'Difícil', de: 2, ate: 3 },
  4: { nome: 'Mestre', de: 4, ate: 6 },
};

/** Quantos pares cada tamanho pode ter. */
export const PARES: Readonly<Record<Tamanho, readonly [number, number]>> = {
  5: [4, 5],
  6: [5, 6],
  7: [5, 7],
  8: [7, 9],
  9: [9, 10],
};

export function niveisDe(n: Tamanho): readonly Nivel[] {
  return n === 5 ? [1, 2] : NIVEIS;
}

export function nivelDaNota(nota: number): Nivel | null {
  return NIVEIS.find((v) => nota >= CRITERIOS[v].de && nota <= CRITERIOS[v].ate) ?? null;
}
