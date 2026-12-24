/**
 * Os 36 desenhos das peças: gravuras de cordel, todas nossas.
 *
 * A ORDEM NUNCA MUDA: a mesa é uma lista de posições daqui, e o desafio do dia sai dela. Para trocar um desenho,
 * ponha o novo, com outro id, no lugar do antigo e mande o antigo para APOSENTADOS: os folhetos guardam o id.
 */
import { SOL_A_CAJU } from './cordel';
import { ZABUMBA_A_MILHO } from './cordelA';
import { CHAPEU_A_BEIJA_FLOR } from './cordelB';
import type { Desenho } from './goivas';

export type { Desenho };

export const DESENHOS: readonly Desenho[] = [...SOL_A_CAJU, ...ZABUMBA_A_MILHO, ...CHAPEU_A_BEIJA_FLOR];

/** Os que já saíram do jogo, mas ainda aparecem em folhetos guardados. */
export const APOSENTADOS: readonly Desenho[] = [];

const POR_ID = new Map([...DESENHOS, ...APOSENTADOS].map((d) => [d.id, d]));

/** Também acha os aposentados. null: um id que esta versão do jogo não conhece. */
export function desenhoPorId(id: string): Desenho | null {
  return POR_ID.get(id) ?? null;
}
