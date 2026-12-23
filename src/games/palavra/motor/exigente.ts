/**
 * Modo exigente (design, telas [2] e [3]): letra no lugar fica na casa; letra em outro lugar precisa
 * aparecer, contando as repetidas. A que não está continua permitida.
 */
import { LETRAS, type Lance } from './dicas';

/** O que falta no palpite. O texto de cada caso está em textos.ts. */
export type Falta =
  /** A letra precisa ficar nesta casa (0 a 4). */
  | { tipo: 'casa'; letra: string; casa: number }
  /** Faltam `faltam` desta letra; `usou`: o palpite já tem alguma, só não o bastante. */
  | { tipo: 'letra'; letra: string; faltam: number; usou: boolean };

const quantas = (letras: string, letra: string) => letras.split(letra).length - 1;

/** A primeira dica que o palpite deixou de usar, ou null. As casas vêm antes das letras soltas. */
export function faltaNoPalpite(palpite: string, lances: readonly Lance[]): Falta | null {
  for (let casa = 0; casa < LETRAS; casa++) {
    for (const { letras, dicas } of lances) {
      if (dicas[casa] === 2 && palpite[casa] !== letras[casa]) return { tipo: 'casa', letra: letras[casa], casa };
    }
  }
  // De cada letra, o máximo que já acendeu de uma vez só: é quantas a secreta tem com certeza.
  const minimo = new Map<string, number>();
  for (const { letras, dicas } of lances) {
    const acesas = [...letras].filter((_, i) => dicas[i] > 0).join('');
    for (const letra of new Set(acesas)) minimo.set(letra, Math.max(minimo.get(letra) ?? 0, quantas(acesas, letra)));
  }
  for (const [letra, precisa] of minimo) {
    const tem = quantas(palpite, letra);
    if (tem < precisa) return { tipo: 'letra', letra, faltam: precisa - tem, usou: tem > 0 };
  }
  return null;
}
