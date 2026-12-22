/**
 * As cartas do Truco: o baralho "sujo" de 40 (sem 8, 9, 10 e coringas). Cada carta é um texto de
 * 2 caracteres, posto + naipe: '4o', 'Qc', 'Ap' (design 7.3). Texto curto e igual em todo lugar:
 * vai no estado, na visão e nos testes sem conversão.
 *
 * O motor inteiro é puro: não importa nada de fora da pasta `motor/` (pureza.test.ts).
 */

/** Os postos na ordem comum, do mais fraco ao mais forte. É também o ciclo da vira. */
export const POSTOS = Object.freeze(['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'] as const);
export type Posto = (typeof POSTOS)[number];

/** Os naipes na ordem das manilhas, da mais fraca à mais forte: ouros, espadas, copas e paus (o zap). */
export const NAIPES = Object.freeze(['o', 'e', 'c', 'p'] as const);
export type Naipe = (typeof NAIPES)[number];

export type Carta = `${Posto}${Naipe}`;

/** As 40 cartas, posto a posto (do 4 ao 3) e, dentro do posto, na ordem dos naipes. */
export const BARALHO: readonly Carta[] = Object.freeze(
  POSTOS.flatMap((posto) => NAIPES.map((naipe): Carta => `${posto}${naipe}`)),
);

/** A mesa do Truco Paulista: 4 lugares, 2 duplas (lugar 0 e 2 contra 1 e 3), sentido 0 → 1 → 2 → 3. */
export const LUGARES = 4;

/** Cartas de cada um por mão. */
export const CARTAS_NA_MAO = 3;

export function postoDe(carta: Carta): Posto {
  return carta[0] as Posto;
}

export function naipeDe(carta: Carta): Naipe {
  return carta[1] as Naipe;
}

/** Confere se um valor qualquer (vindo da rede, por exemplo) é uma das 40 cartas. */
export function ehCarta(valor: unknown): valor is Carta {
  return typeof valor === 'string' && (BARALHO as readonly string[]).includes(valor);
}

/** O posto seguinte no ciclo da vira: 4 → 5 → 6 → 7 → Q → J → K → A → 2 → 3 → 4. */
export function proximoPosto(posto: Posto): Posto {
  return POSTOS[(POSTOS.indexOf(posto) + 1) % POSTOS.length];
}
