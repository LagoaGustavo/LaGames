/**
 * Os 5 níveis do Sudoku (estudo 4.4; design 7.3): o que cada um permite, o que exige e
 * quantas pistas deixa.
 *
 * - Fácil: só os "únicos" e NÃO é mínimo (para em ~38 pistas, aceita de 36 a 40).
 * - Médio a Mestre: teto 2 a 5, exigem ao menos uma técnica do próprio nível e são
 *   mínimos por pares (simetria de 180°).
 * - O que o avaliador não fecha dentro do teto é descartado (o gerador tenta de novo).
 * - O critério "pouca folga" do Médio fica DESLIGADO na v1: o limite ainda não tem número
 *   (calibrar jogando). Ligar muda os puzzles: sobe o ALGORITMO.
 */
import type { Avaliacao } from './avaliador';
import { TECNICAS } from './tecnicas';
import type { IdDaTecnica, Nivel, Tecnica } from './tecnicas';

/**
 * A versão do jeito de gerar: PRNG, hash32, embaralhar, a ordem das técnicas, o tamanho das
 * cadeias, os critérios abaixo, o teto de tentativas e o sorteio do nível do dia. Qualquer
 * mudança que altere o puzzle de uma semente obriga a subir este número (design 7.3).
 */
export const ALGORITMO = 1;

/** Os níveis, do mais fácil ao mais difícil. */
export const NIVEIS: readonly Nivel[] = [1, 2, 3, 4, 5];

export interface CriterioDoNivel {
  nivel: Nivel;
  nome: string;
  /** As técnicas permitidas (o teto), na ordem de tentativa. */
  permitidas: readonly Tecnica[];
  /** Ao menos uma destas tem de aparecer na solução: as do próprio nível. */
  exigidas: readonly IdDaTecnica[];
  /** Para de tirar pistas ao chegar aqui (sem alvo, o puzzle fica mínimo por pares). */
  alvoDePistas?: number;
  /** Quantas pistas o puzzle pode ter (só no Fácil). */
  faixaDePistas?: readonly [number, number];
}

function criterio(nivel: Nivel, nome: string, extra: Partial<CriterioDoNivel> = {}): CriterioDoNivel {
  return {
    nivel,
    nome,
    permitidas: TECNICAS.filter((t) => t.nivel <= nivel),
    exigidas: TECNICAS.filter((t) => t.nivel === nivel).map((t) => t.id),
    ...extra,
  };
}

export const CRITERIOS: Readonly<Record<Nivel, CriterioDoNivel>> = {
  1: criterio(1, 'Fácil', { alvoDePistas: 38, faixaDePistas: [36, 40] }),
  2: criterio(2, 'Médio'),
  3: criterio(3, 'Difícil'),
  4: criterio(4, 'Especialista'),
  5: criterio(5, 'Mestre'),
};

/**
 * O puzzle serve para o nível? Fechou só com as permitidas, usou ao menos uma exigida e
 * (no Fácil) tem pistas dentro da faixa. A avaliação tem de ter sido feita com as
 * permitidas do nível.
 */
export function serveParaONivel(nivel: Nivel, avaliacao: Avaliacao, pistas: number): boolean {
  const c = CRITERIOS[nivel];
  if (!avaliacao.resolvido || !c.exigidas.some((id) => avaliacao.usos[id])) return false;
  if (c.faixaDePistas && (pistas < c.faixaDePistas[0] || pistas > c.faixaDePistas[1])) return false;
  return true;
}
