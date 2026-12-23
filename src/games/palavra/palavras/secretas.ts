/** As respostas do modo um celular: a do dia, igual para todos, e as do jogo livre. Tudo em chaves. */
import { posicaoDoDia } from '../motor/dia';
import { DIA, PRIMEIRO_DIA } from './dia';
import { chave } from './leitor';
import { LIVRE } from './livre';
import { SORTEAVEIS } from './sorteaveis';

/** `data`: 'AAAA-MM-DD', a do celular (`dataLocal`, em src/core/data.ts). */
export function palavraDoDia(data: string): string {
  return chave(SORTEAVEIS[DIA[posicaoDoDia(data, PRIMEIRO_DIA, DIA.length)]]);
}

export const LIVRES: readonly string[] = LIVRE.map(chave);

/** Uma palavra livre que ainda não saiu; se todas já saíram, qualquer uma. */
export function sortearLivre(jogadas: Iterable<string>, aleatorio: () => number): string {
  const fora = new Set(jogadas);
  const restam = LIVRES.filter((p) => !fora.has(p));
  const de = restam.length ? restam : LIVRES;
  return de[Math.floor(aleatorio() * de.length)];
}
