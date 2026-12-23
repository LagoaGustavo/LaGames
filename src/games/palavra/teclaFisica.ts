/** O teclado físico (design 3.4): letras, Enter, Backspace e setas. Á e Ç viram a letra simples. */
import { chave } from './palavras/leitor';

/**
 * O que uma tecla faz, na tela ou no teclado físico: uma letra (a a z), 'apaga', 'limpa', 'esquerda',
 * 'direita', 'tenta' ou, na corrida, 'pula'.
 */
export type Tecla = string;

const COMANDOS: Readonly<Record<string, Tecla>> = { Enter: 'tenta', Backspace: 'apaga', ArrowLeft: 'esquerda', ArrowRight: 'direita' };

type EventoDeTecla = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat'>;

/** null: não é do jogo (atalho do navegador, número, F5, letra que se repete por ficar apertada). */
export function teclaFisica(e: EventoDeTecla): Tecla | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  // Só apagar e andar se repetem: uma letra presa encheria a linha, e um Enter preso tentaria de novo.
  if (e.repeat && !/^(Backspace|Arrow)/.test(e.key)) return null;
  const letra = chave(e.key);
  return COMANDOS[e.key] ?? (/^[a-z]$/.test(letra) ? letra : null);
}
