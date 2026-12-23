/**
 * A meta da corrida: quantas palavras é preciso acertar para ganhar (design 7.2). A mesma conta no
 * servidor, que confere o número, e na tela, que o oferece. Puro.
 */

/** Os atalhos da tela. Fora deles, qualquer número inteiro da menor à maior. */
export const ATALHOS = [5, 10, 20] as const;
export const META_PADRAO = 5;
export const MENOR_META = 1;
export const MAIOR_META = 50;

export function metaValida(palavras: unknown): palavras is number {
  return Number.isInteger(palavras) && (palavras as number) >= MENOR_META && (palavras as number) <= MAIOR_META;
}

/** O que a pessoa digitou: só os algarismos contam, e acima do teto vale o teto; null: ainda não é uma meta. */
export function metaDigitada(texto: string): number | null {
  const palavras = Math.min(MAIOR_META, Number(texto.replace(/\D/g, '')));
  return metaValida(palavras) ? palavras : null;
}
