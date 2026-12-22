/**
 * Põe os desenhos da zoeira uma vez na página, num `<svg>` escondido (como os das cartas,
 * cartas/naPagina.ts): a roda, a fileira de carinhas e os voos só usam `<use>`. Fica até a página
 * fechar (poucos KB; ids com o prefixo `tc-z-`).
 */
import { marcacaoDaZoeira } from './desenhos';

const ID = 'tc-zoeira-simbolos';

export function garantirDesenhosDaZoeira(): void {
  if (typeof document === 'undefined' || document.getElementById(ID)) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = ID;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  svg.innerHTML = marcacaoDaZoeira();
  document.body.prepend(svg);
}
