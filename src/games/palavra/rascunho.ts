/**
 * O palpite que está sendo escrito: 5 casas e, às vezes, uma tocada para corrigir (design 3.2). Puro:
 * serve ao modo um celular e à corrida.
 *
 * Letra nova entra na primeira casa vazia. Com uma casa tocada, a próxima letra troca só ela; e apagar
 * ali deixa a casa vazia, à espera, sem puxar as outras.
 */
import { LETRAS } from './motor/dicas';
import type { Tecla } from './teclaFisica';

export interface Rascunho {
  /** Uma letra por casa; '' é casa vazia. */
  casas: readonly string[];
  /** A casa tocada para corrigir, que sempre tem letra. */
  tocada: number | null;
}

export const EM_BRANCO: Rascunho = { casas: new Array<string>(LETRAS).fill(''), tocada: null };

export const letrasDe = (r: Rascunho): string => r.casas.join('');

/** A casa da próxima letra, ou null se não cabe mais nenhuma. */
export function casaDaVez({ casas, tocada }: Rascunho): number | null {
  if (tocada !== null) return tocada;
  const vazia = casas.indexOf('');
  return vazia < 0 ? null : vazia;
}

const comCasa = ({ casas }: Rascunho, casa: number, letra: string): Rascunho => ({
  casas: casas.map((l, i) => (i === casa ? letra : l)),
  tocada: null,
});

/* Nas quatro a seguir, nada mudou: devolvem o mesmo objeto. */

export function escrever(r: Rascunho, letra: string): Rascunho {
  const casa = casaDaVez(r);
  return casa === null ? r : comCasa(r, casa, letra);
}

/** Apaga a letra tocada ou, sem nenhuma tocada, a última. */
export function apagar(r: Rascunho): Rascunho {
  const casa = r.tocada ?? r.casas.reduce((ultima, l, i) => (l ? i : ultima), -1);
  return casa < 0 ? r : comCasa(r, casa, '');
}

/** Tocar numa letra a escolhe; tocar de novo, ou numa casa vazia, desiste. */
export function tocarCasa(r: Rascunho, casa: number): Rascunho {
  const tocada = r.casas[casa] && casa !== r.tocada ? casa : null;
  return tocada === r.tocada ? r : { ...r, tocada };
}

/** As setas do teclado físico: de letra em letra; depois da última, volta a escrever no fim. */
export function andar(r: Rascunho, passo: -1 | 1): Rascunho {
  let casa = (r.tocada ?? LETRAS) + passo;
  while (casa >= 0 && casa < LETRAS && !r.casas[casa]) casa += passo;
  if (casa < 0) return r;
  const tocada = casa < LETRAS ? casa : null;
  return tocada === r.tocada ? r : { ...r, tocada };
}

/** Uma tecla de escrever ou corrigir: como fica o rascunho e o som dela. Sem mudança, o mesmo objeto. */
export function teclar(r: Rascunho, tecla: Tecla): { rascunho: Rascunho; som: 'tecla' | 'apaga' | null } {
  switch (tecla) {
    case 'apaga':
      return { rascunho: apagar(r), som: 'apaga' };
    case 'limpa':
      return { rascunho: letrasDe(r) ? EM_BRANCO : r, som: 'apaga' };
    case 'esquerda':
      return { rascunho: andar(r, -1), som: null };
    case 'direita':
      return { rascunho: andar(r, 1), som: null };
    default:
      return { rascunho: escrever(r, tecla), som: 'tecla' };
  }
}
