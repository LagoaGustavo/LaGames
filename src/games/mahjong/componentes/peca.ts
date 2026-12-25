/** O desenho de uma peça, em texto: a Mesa troca o miolo de uma peça sem passar pelo React. */
import { DESENHOS } from '../desenhos';
import { DEGRAU } from '../toque';

/** A face tem 64 x 80, com os cantos deste raio. */
const [W, H, R] = [64, 80, 8];
// A espessura é do tamanho do degrau entre as camadas: a peça de cima pousa certinho na de baixo.
const X = W * DEGRAU.x;
const Y = H * DEGRAU.y;
/** Para onde a peça cresce: para baixo e para a direita. */
const LONGE = Math.sqrt(X * X + Y * Y);
const RX = (R * X) / LONGE;
const RY = (R * Y) / LONGE;

const ponto = (x: number, y: number) => `${+x.toFixed(2)} ${+y.toFixed(2)}`;
const arco = (x: number, y: number) => `A${R} ${R} 0 0 1 ${ponto(x, y)}`;
/** O lado direito e o de baixo, até `x` e `y` para fora da face. A face cobre o que sobra por dentro. */
const direita = (x: number, y: number) =>
  `M${ponto(W - R + RY, R - RX)}l${ponto(x, y)}${arco(W + x, R + y)}V${H - R + y}${arco(W - R + RX + x, H - R + RY + y)}L${ponto(W - R, H - R)}Z`;
const baixo = (x: number, y: number) =>
  `M${ponto(W - R, H - R)}L${ponto(W - R + RX + x, H - R + RY + y)}${arco(W - R + x, H + y)}H${R + x}${arco(R - RY + x, H - R + RX + y)}L${ponto(R - RY, H - R + RX)}Z`;
/** A sombra no que estiver embaixo: tudo o que a peça cobriria se fosse mais grossa. */
const sombra = (quanto: number) => `<path class="mj-b-sombra" d="${direita(X * quanto, Y * quanto)}${baixo(X * quanto, Y * quanto)}"/>`;

const BLOCO =
  sombra(1.85) +
  sombra(1.4) +
  `<path class="mj-b-baixo" d="${baixo(X, Y)}"/>` +
  `<path class="mj-b-lado" d="${direita(X, Y)}"/>` +
  '<rect class="mj-b-face" x=".8" y=".8" width="62.4" height="78.4" rx="7.4"/>' +
  '<path class="mj-b-luz" d="M3.2 71V10.5Q3.2 3.2 10.5 3.2H53"/>';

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
