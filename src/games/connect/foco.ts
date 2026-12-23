/**
 * O foco do teclado e do leitor de tela (design 6): nunca fica no nada, e as teclas do jogo
 * não roubam a tecla de um botão focado. Puro: recebe os elementos, não procura no DOM.
 */

/** Ninguém tem o foco: a página, um elemento que saiu dela ou que ficou atrás de uma folha (inerte). */
export function focoPerdido(ativo: Element | null): boolean {
  return !ativo || ativo === ativo.ownerDocument.body || !ativo.isConnected || ativo.closest('[inert]') !== null;
}

/**
 * O foco se perdeu porque quem o tinha sumiu ou foi desativado (o "Refazer" que some, o
 * "Desligar o pincel"). Um clique num canto vazio também solta o foco, mas aí quem o tinha
 * continua ali: esse fica como está.
 */
export function focoSumiu(ativo: Element | null, ultimo: Element | null): boolean {
  if (!ultimo || !focoPerdido(ativo)) return false;
  return !ultimo.isConnected || ultimo.matches(':disabled');
}

/** O alvo da tecla é um controle que já usa Espaço e Enter (botão, link, campo). */
export function alvoNativo(alvo: EventTarget | null): boolean {
  const el = alvo as Element | null;
  return typeof el?.closest === 'function' && el.closest('button, a[href], input, select, textarea, [contenteditable="true"]') !== null;
}
