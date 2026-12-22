/**
 * Embaralhar e dar as cartas (design 7.3). O motor não sorteia sozinho: recebe o `aleatorio` de
 * quem chama (no servidor, o sorteio criptográfico da sala; nos testes, o `mulberry32` com
 * semente, que dá sempre a mesma sequência).
 */
import { BARALHO, CARTAS_NA_MAO, LUGARES, type Carta } from './cartas';

/** Um sorteador: cada chamada devolve um número em [0, 1). */
export type Aleatorio = () => number;

/**
 * PRNG mulberry32 (32 bits de estado), o mesmo do motor do Sudoku. Só contas inteiras
 * (Math.imul, >>> 0): a mesma semente dá a mesma sequência em todo motor JavaScript.
 */
export function mulberry32(semente: number): Aleatorio {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher–Yates de trás para frente, `j = floor(aleatorio() × (i + 1))`. Devolve uma cópia: a
 * lista recebida não muda. Com 53 bits de sorteio o viés para n ≤ 40 é desprezível.
 */
export function embaralhar<T>(lista: readonly T[], aleatorio: Aleatorio): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    const t = copia[i];
    copia[i] = copia[j];
    copia[j] = t;
  }
  return copia;
}

/** As 40 cartas numa ordem nova. O Truco embaralha a cada mão. */
export function baralhoEmbaralhado(aleatorio: Aleatorio): Carta[] {
  return embaralhar(BARALHO, aleatorio);
}

export interface Distribuicao {
  /** Por lugar, as 3 cartas na ordem em que chegaram. */
  maos: Carta[][];
  vira: Carta;
  /** O que sobrou do baralho: segredo, nunca sai do servidor. */
  monte: Carta[];
}

/**
 * Dá as cartas uma de cada vez, a partir de `primeiro` (quem está depois de quem deu, isto é, o
 * mão), no sentido do jogo, até cada um ter 3. A vira é a carta seguinte do monte.
 */
export function dar(baralho: readonly Carta[], primeiro: number): Distribuicao {
  const maos: Carta[][] = Array.from({ length: LUGARES }, () => []);
  const dadas = LUGARES * CARTAS_NA_MAO;
  for (let k = 0; k < dadas; k++) maos[(primeiro + k) % LUGARES].push(baralho[k]);
  return { maos, vira: baralho[dadas], monte: baralho.slice(dadas + 1) };
}
