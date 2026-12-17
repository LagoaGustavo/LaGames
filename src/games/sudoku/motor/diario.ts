/**
 * O puzzle do dia: o mesmo em todos os celulares na mesma data (design 7.7).
 *
 * A data é a LOCAL do celular, em texto 'AAAA-MM-DD'. Dela sai a semente, e o primeiro
 * sorteio dessa semente escolhe o nível (decisão do dono: aleatório, chances iguais); só
 * depois vem o resto da geração, com o mesmo sorteador. Nada aqui lê o relógio: quem chama
 * passa a data.
 */
import { hash32, mulberry32 } from './aleatorio';
import type { Sorteio } from './aleatorio';
import { buscaComSorteio, terminarBusca } from './gerador';
import type { Busca, Resultado } from './gerador';
import { ALGORITMO, NIVEIS } from './niveis';
import type { Nivel } from './tecnicas';

const FORMATO = /^\d{4}-\d{2}-\d{2}$/;

/** A data local no formato 'AAAA-MM-DD', com zeros. Nunca toISOString (UTC troca o dia às 21h no Brasil). */
export function dataLocal(quando: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${String(quando.getFullYear()).padStart(4, '0')}-${dois(quando.getMonth() + 1)}-${dois(quando.getDate())}`;
}

/** A semente do dia: hash32('sudoku-diario:' + ALGORITMO + ':' + data). */
export function sementeDoDia(data: string): number {
  if (!FORMATO.test(data)) throw new Error(`Data fora do formato AAAA-MM-DD: "${data}".`);
  return hash32(`sudoku-diario:${ALGORITMO}:${data}`);
}

/** O sorteador do dia, já com o nível sorteado (o primeiro sorteio). */
function comecarODia(data: string): { nivel: Nivel; sorteio: Sorteio } {
  const sorteio = mulberry32(sementeDoDia(data));
  const nivel = NIVEIS[Math.floor(sorteio() * NIVEIS.length)];
  return { nivel, sorteio };
}

/** O nível sorteado para o dia (o mesmo em todo celular). */
export function nivelDoDia(data: string): Nivel {
  return comecarODia(data).nivel;
}

/** A busca do puzzle do dia, uma tentativa por chamada (para o Worker ou para a tela). */
export function criarBuscaDoDia(data: string): Busca {
  const { nivel, sorteio } = comecarODia(data);
  return buscaComSorteio(nivel, sorteio);
}

/** O puzzle do dia, de uma vez. */
export function puzzleDoDia(data: string): Resultado {
  return terminarBusca(criarBuscaDoDia(data));
}
