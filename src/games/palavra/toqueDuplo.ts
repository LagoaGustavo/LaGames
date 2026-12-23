/**
 * O toque duplo de quem aperta tudo duas vezes. O primeiro toque troca a tela, e o segundo cairia no botão
 * que surgiu ali embaixo: em "Encerrar agora", encerraria sem a pergunta; em "Mudar a meta", largaria
 * outra corrida. Puro: quem ouve os toques é `useToqueDuplo` (ganchos.ts).
 */

/** O segundo toque de um toque duplo chega até este tempo depois do primeiro. */
const TOQUE_DUPLO_MS = 400;
/** E cai a até isto dele. */
const MESMO_LUGAR_PX = 24;

export interface Toque {
  x: number;
  y: number;
  emMs: number;
}

/**
 * O toque de agora repete o de antes? Só se o botão de antes já saiu da frente: a mesma tecla duas vezes
 * são duas letras, e teclas vizinhas em seguida também.
 */
export function repeteOToque(antes: Toque | null, saiuDaFrente: boolean, agora: Toque): boolean {
  return antes !== null && saiuDaFrente && agora.emMs - antes.emMs < TOQUE_DUPLO_MS && Math.hypot(agora.x - antes.x, agora.y - antes.y) <= MESMO_LUGAR_PX;
}
