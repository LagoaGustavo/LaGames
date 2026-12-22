/**
 * Os desenhos das peças das cartas e da identidade (design 2.6, 2.7 e [6]), em texto SVG.
 * Viram `<symbol>` (pecas.ts) e são reutilizados com `<use>`: cada desenho existe uma vez só
 * na página, por mais cartas que haja.
 *
 * Cores: as fixas da identidade (tinta, creme, mostarda) vão escritas; a cor do naipe é
 * `currentColor` (quem usa a peça põe `color`); o verso usa `var(--tc-verso)`, que acompanha
 * o estilo de mesa (feltro: vinho; madeira: azulejo) também dentro do `<use>`.
 */

export const COR = {
  tinta: '#1B1B1B',
  creme: '#FFF8EC',
  cremeBorda: '#D8CBB5',
  mostarda: '#F2BF2E',
  vermelho: '#C62828',
} as const;

const T = COR.tinta;
const CR = COR.creme;
const M = COR.mostarda;

/* ------------------------------------------------------------------ Naipes (caixa -50..50) */

/** Naipes cheios: o paus com três bolas bem separadas (o do zap) e o ouros mais largo que alto. */
export const NAIPES_SVG = {
  c: '<path d="M0 46 C-20 29 -50 9 -50 -14 C-50 -35 -36 -47 -21 -47 C-10 -47 -3 -40 0 -31 C3 -40 10 -47 21 -47 C36 -47 50 -35 50 -14 C50 9 20 29 0 46 Z"/>',
  o: '<path d="M0 -46 C13 -27 31 -11 50 0 C31 11 13 27 0 46 C-13 27 -31 11 -50 0 C-31 -11 -13 -27 0 -46 Z"/>',
  e: '<path d="M0 -50 C18 -28 50 -10 50 13 C50 31 37 41 23 41 C13 41 7 36 3 30 C4 41 9 47 17 50 H-17 C-9 47 -4 41 -3 30 C-7 36 -13 41 -23 41 C-37 41 -50 31 -50 13 C-50 -10 -18 -28 0 -50 Z"/>',
  p: '<circle cx="0" cy="-27" r="20"/><circle cx="-25" cy="7" r="20"/><circle cx="25" cy="7" r="20"/><circle cx="0" cy="0" r="11"/><path d="M-6 5 C-5 28 -12 40 -22 50 H22 C12 40 5 28 6 5 Z"/>',
} as const;

/* ------------------------------------------------------------------ Figuras (caixa da carta 100×140) */

// Partes comuns: tronco na cor do naipe, pescoço e rosto creme, contorno de tinta de 2.
const TRONCO = `<path d="M24 142 C25 113 41 101 62 101 C83 101 99 113 100 142 Z" fill="currentColor" stroke="${T}" stroke-width="2"/>`;
const PESCOCO = `<rect x="57" y="88" width="10" height="15" fill="${CR}" stroke="${T}" stroke-width="2"/>`;
const ORELHAS = `<circle cx="47" cy="77" r="3.6" fill="${CR}" stroke="${T}" stroke-width="2"/><circle cx="77" cy="77" r="3.6" fill="${CR}" stroke="${T}" stroke-width="2"/>`;
const ROSTO = `<circle cx="62" cy="76" r="15" fill="${CR}" stroke="${T}" stroke-width="2"/>`;
const OLHOS = `<circle cx="56.5" cy="75" r="1.9" fill="${T}"/><circle cx="67.5" cy="75" r="1.9" fill="${T}"/>`;

/**
 * J — o garçom: colete na cor do naipe, camisa creme, gravata-borboleta, pano no ombro e a
 * bandeja sempre com petisco (nunca bebida).
 */
export const GARCOM = [
  TRONCO,
  `<path d="M52 101 L62 116 L72 101 Z" fill="${CR}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
  `<path d="M28 122 C31 108 39 102 47 101 L45 132 Z" fill="${CR}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
  `<path d="M33 113 L45 115 M31 120 L45 122" stroke="currentColor" stroke-width="2.4"/>`,
  `<path d="M72 117 V140 M52 117 V140" stroke="${T}" stroke-width="1.6" opacity=".5"/>`,
  PESCOCO,
  ORELHAS,
  ROSTO,
  OLHOS,
  `<path d="M57 83 Q62 86.5 67 83" stroke="${T}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  `<path d="M46 74 C44 56 80 56 78 74 C76 66 70 63 62 64 C55 64 49 66 46 74 Z" fill="${T}"/>`,
  `<path d="M58 64 C60 61 64 60 67 61" stroke="${CR}" stroke-width="1.4" fill="none" opacity=".7"/>`,
  `<path d="M54 99 L62 103.5 L70 99 V108 L62 103.5 L54 108 Z" fill="${T}" stroke="${T}" stroke-width="1.2" stroke-linejoin="round"/>`,
  `<path d="M90 126 C89 116 87 109 85 103" stroke="${T}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  `<ellipse cx="83" cy="99" rx="11.5" ry="3.2" fill="${T}"/>`,
  `<path d="M74 96 C74 91 80 90 81 95 Z M83 95 C83 90 90 89 91 94 Z" fill="${M}" stroke="${T}" stroke-width="1.5" stroke-linejoin="round"/>`,
  `<circle cx="86" cy="91" r="2.8" fill="${M}" stroke="${T}" stroke-width="1.5"/>`,
  `<circle cx="85" cy="104" r="3.6" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
].join('');

/** Q — a sambista da roda: lenço na cabeça (com bolinhas mostarda), argolas e pandeiro. */
export const SAMBISTA = [
  TRONCO,
  `<path d="M42 105 Q47 111 52 105 Q57 111 62 105 Q67 111 72 105 Q77 111 82 105" stroke="${CR}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  PESCOCO,
  `<path d="M46 80 C42 88 44 96 50 98 L52 90 Z M78 80 C82 88 80 96 74 98 L72 90 Z" fill="${T}"/>`,
  ROSTO,
  OLHOS,
  `<path d="M54 71.5 L58 70.5 M66 70.5 L70 71.5" stroke="${T}" stroke-width="1.6" stroke-linecap="round"/>`,
  `<path d="M57 82 Q62 87 67 82 Q62 84 57 82 Z" fill="${COR.vermelho}" stroke="${T}" stroke-width="1.6" stroke-linejoin="round"/>`,
  `<path d="M44 77 C42 54 82 54 80 77 C76 65 48 65 44 77 Z" fill="currentColor" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
  `<path d="M77 61 C86 55 92 62 87 68 C85 64 81 64 78 66 Z" fill="currentColor" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
  `<circle cx="52" cy="63" r="1.7" fill="${M}"/><circle cx="62" cy="60" r="1.7" fill="${M}"/><circle cx="72" cy="62" r="1.7" fill="${M}"/><circle cx="57" cy="68" r="1.4" fill="${M}"/><circle cx="67" cy="67" r="1.4" fill="${M}"/>`,
  `<circle cx="46.5" cy="86" r="4.5" fill="none" stroke="${M}" stroke-width="2.2"/><circle cx="77.5" cy="86" r="4.5" fill="none" stroke="${M}" stroke-width="2.2"/>`,
  `<circle cx="83" cy="117" r="12" fill="${M}" stroke="${T}" stroke-width="2"/><circle cx="83" cy="117" r="7" fill="${CR}" stroke="${T}" stroke-width="1.5"/>`,
  `<g fill="${T}"><circle cx="83" cy="105.5" r="1.7"/><circle cx="94.5" cy="117" r="1.7"/><circle cx="83" cy="128.5" r="1.7"/><circle cx="71.5" cy="117" r="1.7"/></g>`,
  `<circle cx="74" cy="125" r="4" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
].join('');

/** K — o dono do bar: bigode, avental, lápis atrás da orelha e chapéu-coco com o naipe na fita. */
export const DONO_DO_BAR = [
  TRONCO,
  `<path d="M45 104 H79 V142 H45 Z" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
  `<path d="M49 104 L55 96 M75 104 L69 96" stroke="${T}" stroke-width="2"/>`,
  `<path d="M45 116 H79" stroke="${T}" stroke-width="1.4" opacity=".45"/>`,
  PESCOCO,
  ORELHAS,
  ROSTO,
  OLHOS,
  `<path d="M52.5 70 L59 69 M65 69 L71.5 70" stroke="${T}" stroke-width="2.2" stroke-linecap="round"/>`,
  `<path d="M50 85 C54 79 59 82 62 80 C65 82 70 79 74 85 C70 88 65 86 62 85 C59 86 54 88 50 85 Z" fill="${T}"/>`,
  `<path d="M47 66 C47 47 77 47 77 66 Z" fill="${T}"/><rect x="39" y="64" width="46" height="5" rx="2.5" fill="${T}"/>`,
  `<rect x="47.5" y="58.5" width="29" height="5.5" fill="${M}"/>`,
  `<path d="M78 72 L87 62" stroke="${M}" stroke-width="3.4" stroke-linecap="round"/><path d="M87 62 L89.5 59.5" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`,
].join('');

/* ------------------------------------------------------------------ Verso, faixa, olhos */

/** Trama diagonal clara do verso (losangos pequenos), sem o meio onde fica o losango mostarda. */
function trama(): string {
  let d = '';
  for (let y = 16; y <= 126; y += 14) {
    for (let x = 15 + ((y / 14) % 2) * 7; x <= 86; x += 14) {
      if (Math.abs(x - 50) < 24 && Math.abs(y - 70) < 26) continue;
      d += `M${x} ${y - 4}L${x + 4} ${y}L${x} ${y + 4}L${x - 4} ${y}Z`;
    }
  }
  return d;
}

/** Verso: filete creme, o fundo do estilo de mesa (vinho ou azulejo), a trama e o losango mostarda. */
export const VERSO = [
  `<rect x="0.5" y="0.5" width="99" height="139" rx="8" fill="${CR}" stroke="${COR.cremeBorda}" stroke-width="1"/>`,
  `<rect x="5" y="5" width="90" height="130" rx="5" style="fill:var(--tc-verso, #6B1E2A)"/>`,
  `<path d="${trama()}" fill="none" stroke="${CR}" stroke-opacity=".32" stroke-width="1.6"/>`,
  `<path d="M50 46 L73 70 L50 94 L27 70 Z" fill="${M}" stroke="${CR}" stroke-width="4" stroke-linejoin="round"/>`,
  `<path d="M50 60 L60 70 L50 80 L40 70 Z" fill="none" stroke="${T}" stroke-width="2" opacity=".55"/>`,
].join('');

/** A faixa mostarda do apelido da manilha, embaixo da carta aberta (design 2.6). Caixa 94×17. */
export const FAIXA = `<rect x="0.75" y="0.75" width="92.5" height="15.5" rx="1.5" fill="${M}" stroke="${T}" stroke-width="1.5"/>`;

/**
 * Os olhos desenhados do selo "N assistindo" ([6]): nunca o emoji do sistema, que muda de
 * celular para celular. Creme com contorno de tinta, olhando de lado. Caixa 40×24.
 */
export const OLHOS_DO_SELO = [
  `<ellipse cx="11" cy="12" rx="9" ry="10.5" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
  `<ellipse cx="29" cy="12" rx="9" ry="10.5" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
  `<circle cx="14.5" cy="13" r="4.2" fill="${T}"/><circle cx="32.5" cy="13" r="4.2" fill="${T}"/>`,
  `<circle cx="15.8" cy="11.4" r="1.3" fill="${CR}"/><circle cx="33.8" cy="11.4" r="1.3" fill="${CR}"/>`,
].join('');
