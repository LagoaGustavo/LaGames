/**
 * A força de cada carta (design 7.3). Comum = índice do posto na ordem comum (4 = 0 … 3 = 9; o
 * naipe não conta); manilha = 10 + o nível dela (ouros 10, espadas 11, copas 12, zap 13); carta
 * jogada coberta = −1 (perde de qualquer aberta; duas cobertas empatam).
 */
import { POSTOS, postoDe, proximoPosto, type Carta, type Posto } from './cartas';
import { PAULISTA, type Variante } from './variante';

/** Força de uma carta jogada de costas. */
export const FORCA_COBERTA = -1;

/** O posto das manilhas no Paulista: o seguinte ao da vira (vira J → manilhas K; vira 3 → os 4). */
export function manilhaDa(vira: Carta): Posto {
  return proximoPosto(postoDe(vira));
}

/** Nível da carta entre as manilhas (0 = ouros … 3 = zap), ou null se ela não é manilha com essa vira. */
export function nivelDeManilha(carta: Carta, vira: Carta, variante: Variante = PAULISTA): number | null {
  const nivel = variante.manilhas(vira).indexOf(carta);
  return nivel < 0 ? null : nivel;
}

export function forca(carta: Carta, vira: Carta, variante: Variante = PAULISTA): number {
  const nivel = nivelDeManilha(carta, vira, variante);
  return nivel === null ? POSTOS.indexOf(postoDe(carta)) : POSTOS.length + nivel;
}

/** Força de uma carta na mesa: a coberta vale −1, seja ela qual for. */
export function forcaDaJogada(jogada: { carta: Carta; coberta: boolean }, vira: Carta, variante: Variante = PAULISTA): number {
  return jogada.coberta ? FORCA_COBERTA : forca(jogada.carta, vira, variante);
}

/** 1 se `a` ganha de `b`, −1 se perde, 0 se empatam (o "melou"). */
export function comparar(a: Carta, b: Carta, vira: Carta, variante: Variante = PAULISTA): number {
  return Math.sign(forca(a, vira, variante) - forca(b, vira, variante));
}
