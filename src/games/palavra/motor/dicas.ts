/**
 * As dicas de um palpite (design 6). Roda no celular e, na corrida, só no servidor.
 *
 * Uma letra só acende tantas vezes quantas aparece na secreta. As que estão no lugar contam
 * primeiro; as outras acendem da esquerda para a direita, enquanto houver sobra.
 *
 * Palpite e secreta são sempre CHAVES: 5 letras de a a z, sem acento e com ç = c.
 */

export const LETRAS = 5;
export const TENTATIVAS = 6;

/** 0: não está. 1: em outro lugar. 2: no lugar. */
export type Dica = 0 | 1 | 2;

/** Um palpite já respondido. */
export interface Lance {
  letras: string;
  dicas: readonly Dica[];
}

export function dicas(palpite: string, secreta: string): Dica[] {
  const resposta: Dica[] = [0, 0, 0, 0, 0];
  const sobra: Record<string, number> = {};
  // 1ª volta: as que estão no lugar; o resto da secreta vira sobra.
  for (let i = 0; i < LETRAS; i++) {
    if (palpite[i] === secreta[i]) resposta[i] = 2;
    else sobra[secreta[i]] = (sobra[secreta[i]] ?? 0) + 1;
  }
  // 2ª volta: as outras gastam a sobra.
  for (let i = 0; i < LETRAS; i++) {
    if (resposta[i] === 0 && sobra[palpite[i]] > 0) {
      resposta[i] = 1;
      sobra[palpite[i]]--;
    }
  }
  return resposta;
}
