/**
 * Quem leva a vaza e quem abre a seguinte (design 7.3).
 *
 * - Ganha a dupla da maior carta. Conta a maior de cada dupla: se as duas têm o mesmo valor, a
 *   vaza **melou** (empatou). Dois parceiros empatados no topo: a vaza é da dupla.
 * - Abre a próxima quem jogou a carta vencedora; com parceiros empatados no topo, quem jogou
 *   primeiro dos dois; depois de vaza melada, quem abriu a melada (Pagat).
 */
import type { Carta } from './cartas';
import { forcaDaJogada } from './forca';
import { duplaDe, type Dupla } from './placar';
import { PAULISTA, type Variante } from './variante';

export interface Jogada {
  lugar: number;
  carta: Carta;
  coberta: boolean;
}

/** A dupla que levou a vaza, ou 'empate' quando melou. */
export type VencedorDaVaza = Dupla | 'empate';

/** Resultado de uma vaza completa (as 4 jogadas, na ordem em que foram feitas). */
export function resultadoDaVaza(
  jogadas: readonly Jogada[],
  vira: Carta,
  variante: Variante = PAULISTA,
): { vencedor: VencedorDaVaza; abre: number } {
  // A melhor de cada dupla. O `>` estrito guarda a primeira jogada: parceiros empatados no topo,
  // abre quem jogou primeiro.
  const melhor = [
    { lugar: -1, forca: -Infinity },
    { lugar: -1, forca: -Infinity },
  ];
  for (const jogada of jogadas) {
    const forca = forcaDaJogada(jogada, vira, variante);
    const daDupla = melhor[duplaDe(jogada.lugar)];
    if (forca > daDupla.forca) {
      daDupla.lugar = jogada.lugar;
      daDupla.forca = forca;
    }
  }
  const [azul, laranja] = melhor;
  if (azul.forca === laranja.forca) return { vencedor: 'empate', abre: jogadas[0].lugar };
  const venceu = azul.forca > laranja.forca ? azul : laranja;
  return { vencedor: duplaDe(venceu.lugar), abre: venceu.lugar };
}
