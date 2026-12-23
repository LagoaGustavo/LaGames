import type { RegrasOnline } from '../src/core/sala/contrato';
import { regrasDoMural } from '../src/games/mural/regras';
import { regrasDaCorrida } from '../src/games/palavra/corrida/regras';
import { regrasDoPapelito } from '../src/games/papelito/regras';
import { regrasDoTruco } from '../src/games/truco/regras';

/**
 * As regras de cada jogo online, para o servidor.
 *
 * É a única lista de jogos do projeto: o Worker é empacotado por outra
 * ferramenta, que não descobre as pastas sozinha como o Vite. Um jogo com
 * modo "vários aparelhos" acrescenta uma linha aqui (docs/fase-1-salas.md, 7).
 */
export const REGRAS: Readonly<Record<string, RegrasOnline>> = {
  mural: regrasDoMural as RegrasOnline,
  palavra: regrasDaCorrida as RegrasOnline,
  papelito: regrasDoPapelito as RegrasOnline,
  truco: regrasDoTruco as RegrasOnline,
};

export function regrasDe(jogo: string): RegrasOnline | undefined {
  return Object.hasOwn(REGRAS, jogo) ? REGRAS[jogo] : undefined;
}
