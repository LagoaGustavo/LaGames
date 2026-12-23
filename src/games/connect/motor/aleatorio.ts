/**
 * Sorteios com semente: a mesma semente dá sempre a mesma sequência, em qualquer
 * celular. É o que faz o desafio do dia ser igual para todos (docs/jogos/connect-design.md).
 *
 * Só contas inteiras (Math.imul, >>> 0) e a divisão por 2³², que dão o mesmo
 * resultado em todo motor JavaScript. Mudar qualquer coisa aqui muda as fases de
 * todas as sementes: obriga a subir o ALGORITMO.
 */

/** Um sorteador: cada chamada devolve um número em [0, 1). */
export type Sorteio = () => number;

/** PRNG mulberry32 (32 bits de estado). */
export function mulberry32(semente: number): Sorteio {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Embaralha a lista no lugar (Fisher–Yates, do fim para o começo) e a devolve. */
export function embaralhar<T>(lista: T[], sorteio: Sorteio): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    const t = lista[i];
    lista[i] = lista[j];
    lista[j] = t;
  }
  return lista;
}

/** Hash FNV-1a de 32 bits sobre os códigos dos caracteres. Só aceita texto ASCII. */
export function hash32(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    if (c > 127) throw new Error('hash32 só aceita texto ASCII.');
    h = Math.imul(h ^ c, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
