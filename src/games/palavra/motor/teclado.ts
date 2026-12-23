/** O teclado guarda a melhor dica já vista de cada letra (design 3.4 e 6). */
import type { Dica, Lance } from './dicas';

/** Letra → a melhor dica. Letra fora do mapa: ainda não foi usada. */
export type DicasDasTeclas = ReadonlyMap<string, Dica>;

export function dicasDasTeclas(lances: readonly Lance[]): DicasDasTeclas {
  const melhores = new Map<string, Dica>();
  for (const { letras, dicas } of lances) {
    dicas.forEach((dica, i) => {
      const antes = melhores.get(letras[i]);
      if (antes === undefined || dica > antes) melhores.set(letras[i], dica);
    });
  }
  return melhores;
}
