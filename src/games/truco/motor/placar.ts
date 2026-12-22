/**
 * Duplas, tentos e o fim da partida (design 7.3). Lugares 0 e 2 são a dupla 0 (azul), 1 e 3 a
 * dupla 1 (laranja). Partida única até 12 tentos; o placar mostra no máximo 12.
 */
import { LUGARES } from './cartas';
import type { Aleatorio } from './baralho';

export type Dupla = 0 | 1;

/** Tentos por dupla: [dupla 0, dupla 1]. */
export type Placar = readonly [number, number];

/** Quem chega a 12 ganha a partida. */
export const PONTOS_DA_PARTIDA = 12;

/** Com 11, a dupla está na mão de onze (as duas com 11: mão de ferro). */
export const PONTOS_DA_MAO_DE_ONZE = PONTOS_DA_PARTIDA - 1;

export const PLACAR_INICIAL: Placar = Object.freeze([0, 0] as const);

export function duplaDe(lugar: number): Dupla {
  return (lugar % 2) as Dupla;
}

export function outraDupla(dupla: Dupla): Dupla {
  return (1 - dupla) as Dupla;
}

export function parceiroDe(lugar: number): number {
  return (lugar + 2) % LUGARES;
}

/** O lugar seguinte no sentido do jogo. É também como o mão gira de uma mão para a outra. */
export function proximoLugar(lugar: number): number {
  return (lugar + 1) % LUGARES;
}

/** Soma os tentos da dupla, sem passar de 12. Devolve um placar novo. */
export function somar(placar: Placar, dupla: Dupla, tentos: number): Placar {
  const novo: [number, number] = [placar[0], placar[1]];
  novo[dupla] = Math.min(PONTOS_DA_PARTIDA, novo[dupla] + tentos);
  return novo;
}

/** O placar depois do fim de uma mão (sem vencedor, "melou nas três", ninguém marca). */
export function marcar(placar: Placar, fim: { vencedor: Dupla | null; tentos: number }): Placar {
  return fim.vencedor === null ? placar : somar(placar, fim.vencedor, fim.tentos);
}

/** A dupla que fechou 12, ou null se a partida continua. */
export function vencedorDaPartida(placar: Placar): Dupla | null {
  if (placar[0] >= PONTOS_DA_PARTIDA) return 0;
  if (placar[1] >= PONTOS_DA_PARTIDA) return 1;
  return null;
}

/** A dupla na mão de onze: exatamente uma com 11. Com as duas em 11 é mão de ferro, não de onze. */
export function duplaDaOnze(placar: Placar): Dupla | null {
  const onze0 = placar[0] === PONTOS_DA_MAO_DE_ONZE;
  const onze1 = placar[1] === PONTOS_DA_MAO_DE_ONZE;
  if (onze0 === onze1) return null;
  return onze0 ? 0 : 1;
}

/** Que mão o placar pede: normal, de onze (uma dupla com 11) ou de ferro (11 a 11). */
export function especialDoPlacar(placar: Placar): null | 'onze' | 'ferro' {
  if (placar[0] === PONTOS_DA_MAO_DE_ONZE && placar[1] === PONTOS_DA_MAO_DE_ONZE) return 'ferro';
  return duplaDaOnze(placar) === null ? null : 'onze';
}

/** Começo de partida (e da revanche): placar zerado e o mão sorteado. */
export function novaPartida(aleatorio: Aleatorio): { placar: Placar; mao: number } {
  return { placar: PLACAR_INICIAL, mao: Math.floor(aleatorio() * LUGARES) };
}
