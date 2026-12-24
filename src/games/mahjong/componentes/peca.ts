/** O desenho de uma peça, em texto: a Mesa troca o miolo de uma peça sem passar pelo React. */
import { DESENHOS } from '../desenhos';

// Um bloco de 64 x 80, com a espessura para baixo e para a direita.
const X = 6.6;
const Y = 8.3;
const BLOCO =
  '<rect class="mj-b-sombra" x="12.5" y="15.7" width="64" height="80" rx="9"/>' +
  `<path class="mj-b-baixo" d="M0 70V72Q0 76 2.4 77.6L${X + 2.4} ${77.6 + Y}Q${X + 4} ${80 + Y} ${X + 8} ${80 + Y}H${X + 56}Q${X + 60} ${80 + Y} ${X + 61.6} ${77.6 + Y}L62 70Z"/>` +
  `<path class="mj-b-lado" d="M54 0H56Q60 0 61.6 2.4L${X + 61.6} ${Y + 2.4}Q${X + 64} ${Y + 4} ${X + 64} ${Y + 8}V${Y + 72}Q${X + 64} ${Y + 76} ${X + 61.6} ${Y + 77.6}L56 72Z"/>` +
  '<rect class="mj-b-face" x=".7" y=".7" width="62.6" height="78.6" rx="8"/>';

/** `desenho` é a posição em DESENHOS. */
export function mioloDaPeca(desenho: number): string {
  return (
    `<span class="mj-corpo"><svg class="mj-bloco" viewBox="0 0 64 80" aria-hidden="true">${BLOCO}${DESENHOS[desenho].svg}</svg>` +
    '<i class="mj-veu"></i><i class="mj-anel"></i></span>'
  );
}

/** O golpe do carimbo: raios de entalhe que saem de trás das peças. */
export const RAIOS = `<svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from(
  { length: 16 },
  (_, i) => `<path transform="rotate(${i * 22.5})" d="M-3.4-31L0-${i % 2 ? 42 : 49}L3.4-31Z"/>`,
).join('')}</svg>`;
