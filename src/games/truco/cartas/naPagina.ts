/**
 * Põe os símbolos das cartas (e a tinta falhada) uma vez na página, num `<svg>` escondido.
 * A Carta, a Palavra, o carimbo e o selo chamam antes de desenhar: ninguém precisa lembrar de
 * montar nada. Fica até a página fechar (são poucos KB e os ids têm o prefixo `tc-`).
 *
 * Escondido com tamanho zero, nunca `display: none`: com ele, máscaras e recortes param de
 * funcionar em alguns navegadores.
 */
import { marcacaoDosSimbolos } from './pecas';

const ID = 'tc-simbolos';

export function garantirSimbolos(): void {
  if (typeof document === 'undefined' || document.getElementById(ID)) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = ID;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  svg.innerHTML = marcacaoDosSimbolos();
  document.body.prepend(svg);
}
