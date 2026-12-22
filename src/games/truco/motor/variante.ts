/**
 * O que muda de uma variante do Truco para outra (design 7.2): quais são as manilhas e quanto a
 * mão vale a cada pedido. Na v1 só existe o PAULISTA; o Mineiro (manilhas fixas, outra escada)
 * entra depois como outra `Variante`, sem mexer no resto do motor.
 */
import { NAIPES, postoDe, proximoPosto, type Carta } from './cartas';

export interface Variante {
  readonly nome: string;
  /** As 4 manilhas com essa vira, da mais fraca para a mais forte (a última é o zap). */
  readonly manilhas: (vira: Carta) => readonly Carta[];
  /** Quanto a mão vale a cada degrau: sem pedido, TRUCO, SEIS, NOVE e DOZE. */
  readonly escada: readonly number[];
}

/**
 * Truco Paulista (Federação Paulista / UFFS): as manilhas são as 4 cartas do posto seguinte ao da
 * vira, entre elas ouros < espadas < copas < paus (zap); escada 1-3-6-9-12.
 */
export const PAULISTA: Variante = Object.freeze({
  nome: 'paulista',
  manilhas(vira: Carta): readonly Carta[] {
    const posto = proximoPosto(postoDe(vira));
    return NAIPES.map((naipe): Carta => `${posto}${naipe}`);
  },
  escada: Object.freeze([1, 3, 6, 9, 12]),
});
