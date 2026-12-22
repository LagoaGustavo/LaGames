/**
 * A escada dos pedidos (design 7.3): 1 → TRUCO (3) → SEIS → NOVE → DOZE. Correr de um pedido dá
 * ao outro o valor anterior. Depois de um pedido aceito, só a dupla que aceitou pode pedir o
 * próximo. Pedido que já daria o jogo não existe (decisão 8b).
 */
import { PONTOS_DA_PARTIDA, type Dupla, type Placar } from './placar';
import { PAULISTA, type Variante } from './variante';

function degrau(valor: number, variante: Variante): number {
  const i = variante.escada.indexOf(valor);
  if (i < 0) throw new Error(`Valor fora da escada: ${valor}.`);
  return i;
}

/** O valor do próximo pedido, ou null se a mão já vale o máximo (12). */
export function proximoValor(valor: number, variante: Variante = PAULISTA): number | null {
  const i = degrau(valor, variante);
  return i + 1 < variante.escada.length ? variante.escada[i + 1] : null;
}

/** Quanto leva quem pediu se a outra dupla correr: o degrau anterior (TRUCO 1, SEIS 3, NOVE 6, DOZE 9). */
export function valorAoCorrer(pedido: number, variante: Variante = PAULISTA): number {
  const i = degrau(pedido, variante);
  if (i === 0) throw new Error(`${pedido} não é pedido: é o valor da mão sem pedido.`);
  return variante.escada[i - 1];
}

/** Alternância: `podeAumentar` null (ninguém aceitou nada ainda) deixa as duas duplas pedirem. */
export function duplaPodePedir(podeAumentar: Dupla | null, dupla: Dupla): boolean {
  return podeAumentar === null || podeAumentar === dupla;
}

/**
 * O pedido é inútil quando a dupla já fecharia o jogo ganhando a mão sem subir:
 * `placar[dupla] + valorSeGanhar ≥ 12`. O `valorSeGanhar` muda conforme o momento:
 * - pedindo na própria vez: `mao.valor`, o que está valendo;
 * - respondendo a um pedido (o botão de aumentar): `pedido.valor`, porque aceitando a mão já
 *   passa a valer isso (com 9 respondendo a um TRUCO, 9 + 3 ≥ 12: o SEIS! some).
 */
export function pedidoInutil(placar: Placar, dupla: Dupla, valorSeGanhar: number): boolean {
  return placar[dupla] + valorSeGanhar >= PONTOS_DA_PARTIDA;
}
