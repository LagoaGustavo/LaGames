/**
 * Os desenhos dos arremessos e das carinhas (design 2.10 e [16]), em texto SVG: os 5 objetos
 * (tomate, ovo, flor, chinelo, beijo), as 6 carinhas sem alvo (rindo, susto, fogo, olhos, palmas,
 * chorando) e as peças do acerto (a mancha do tomate, a gema, a casca, a pétala, o "POF!", a marca
 * de batom, o coração). Nunca o emoji do sistema, que muda de celular para celular.
 *
 * Mesmo estilo das figuras das cartas: chapados, contorno de tinta de 2 px e **no máximo 3 cores
 * cada** além da tinta. **Sem as cores das duplas, sem o mostarda e sem laranja** (para não parecerem
 * jogada nem confundirem com o anel da dupla laranja, 2.5 regra 2): a gema do ovo é o amarelo
 * cremoso `#FFE9A8`, com contorno de tinta; o fogo é vermelho e creme. Nada de bebida.
 *
 * Cada desenho vira um `<symbol>` (naPagina.ts) e é usado com `<use>`: o voo e o acerto, criados
 * fora do React (efeitos.ts), só põem um `<svg><use/></svg>` na camada. Sem DOM aqui: os testes
 * conferem as cores em Node.
 */
import { EMOJIS, OBJETOS, type Desenho, type Emoji, type Objeto, type PecaDoAcerto } from '../arremessos';
import { LETRAS, montarPalavra } from '../cartas/letras';

/** As cores dos desenhos (as da identidade e as próprias dos objetos). */
export const COR_DA_ZOEIRA = {
  tinta: '#1B1B1B',
  creme: '#FFF8EC',
  cremeBorda: '#D8CBB5',
  /** O tomate e o fogo: vermelho de tomate (não o laranja da dupla). */
  tomate: '#D93025',
  tomateEscuro: '#9E1B14',
  folha: '#3E9B45',
  /** A gema do ovo e o miolo da flor: amarelo cremoso, nunca o mostarda do letreiro (2.10). */
  gema: '#FFE9A8',
  petala: '#E8577E',
  chinelo: '#2F8F6B',
  batom: '#C2185B',
  /** A lágrima das carinhas: água clara, longe do azul da dupla. */
  lagrima: '#BFE6EE',
} as const;

const T = COR_DA_ZOEIRA.tinta;
const CR = COR_DA_ZOEIRA.creme;

export interface DesenhoDaZoeira {
  viewBox: string;
  /** O desenho, em texto SVG (vira o miolo do `<symbol>`). */
  corpo: string;
}

/* ------------------------------------------------------------------ Os 5 objetos (caixa 40 × 40) */

const OBJETO: Readonly<Record<Objeto, string>> = {
  tomate: [
    `<circle cx="20" cy="22.5" r="14.5" fill="${COR_DA_ZOEIRA.tomate}" stroke="${T}" stroke-width="2"/>`,
    `<path d="M12 18 Q13.5 13 18.5 12.5" stroke="${CR}" stroke-opacity=".7" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    `<path d="M20 10 L22.5 4.5" stroke="${T}" stroke-width="2" stroke-linecap="round"/>`,
    `<path d="M13 10.5 L19.5 12 L25.5 8.5 L22.5 13.5 L28.5 14.5 L20 15.5 L13.5 16 L17.5 13 Z" fill="${COR_DA_ZOEIRA.folha}" stroke="${T}" stroke-width="1.6" stroke-linejoin="round"/>`,
  ].join(''),
  ovo: [
    `<path d="M20 4.5 C29 4.5 34 17.5 34 25 C34 33 28 37 20 37 C12 37 6 33 6 25 C6 17.5 11 4.5 20 4.5 Z" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
    `<path d="M13 16 Q14.5 11 19 9.5" stroke="${COR_DA_ZOEIRA.cremeBorda}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  ].join(''),
  flor: [
    `<path d="M20 22 V38" stroke="${COR_DA_ZOEIRA.folha}" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="M20 31.5 Q26.5 27 30.5 30.5 Q25.5 35 20 33.5 Z" fill="${COR_DA_ZOEIRA.folha}" stroke="${T}" stroke-width="1.4" stroke-linejoin="round"/>`,
    `<g fill="${COR_DA_ZOEIRA.petala}" stroke="${T}" stroke-width="1.6"><circle cx="20" cy="8.5" r="6"/><circle cx="28" cy="14.5" r="6"/><circle cx="25" cy="23.5" r="6"/><circle cx="15" cy="23.5" r="6"/><circle cx="12" cy="14.5" r="6"/></g>`,
    `<circle cx="20" cy="16.5" r="4.6" fill="${COR_DA_ZOEIRA.gema}" stroke="${T}" stroke-width="1.6"/>`,
  ].join(''),
  chinelo: [
    `<path d="M14 3.5 C22 2.5 27.5 8 27.5 16 L26.5 33 C25.5 37.5 15 37.5 14 33 L10.5 14 C9.5 8 11 4.5 14 3.5 Z" fill="${COR_DA_ZOEIRA.chinelo}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M12.5 13 Q19 20.5 26.5 13 M19.5 17.5 V9" stroke="${CR}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
    `<path d="M12.5 13 Q19 20.5 26.5 13" stroke="${T}" stroke-width="1" fill="none" stroke-opacity=".5"/>`,
  ].join(''),
  beijo: [
    `<path d="M4 20 C8 12.5 14 11.5 20 15.5 C26 11.5 32 12.5 36 20 C31 28.5 25 31 20 31 C15 31 9 28.5 4 20 Z" fill="${COR_DA_ZOEIRA.batom}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M6 20 Q20 24.5 34 20" stroke="${T}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    `<path d="M11 16.5 Q14 15 17 16.5" stroke="${CR}" stroke-opacity=".75" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  ].join(''),
};

/* ------------------------------------------------------------------ As 6 carinhas (caixa 40 × 40), em cor neutra */

/** O rosto creme com contorno de tinta (rindo, susto, chorando). */
const ROSTO = `<circle cx="20" cy="20" r="17" fill="${CR}" stroke="${T}" stroke-width="2"/>`;

const EMOJI: Readonly<Record<Emoji, string>> = {
  rindo: [
    ROSTO,
    `<path d="M11.5 16.5 Q14.5 12.5 17.5 16.5 M22.5 16.5 Q25.5 12.5 28.5 16.5" stroke="${T}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    `<path d="M10.5 21.5 H29.5 Q28.5 32 20 32 Q11.5 32 10.5 21.5 Z" fill="${T}"/>`,
    `<path d="M14.5 28 Q20 25 25.5 28 Q23.5 31 20 31 Q16.5 31 14.5 28 Z" fill="${COR_DA_ZOEIRA.petala}"/>`,
    `<path d="M5.5 16 Q2.5 21 5.5 24 Q8.5 21 5.5 16 Z M34.5 16 Q37.5 21 34.5 24 Q31.5 21 34.5 16 Z" fill="${COR_DA_ZOEIRA.lagrima}" stroke="${T}" stroke-width="1.2"/>`,
  ].join(''),
  susto: [
    ROSTO,
    `<circle cx="14" cy="17" r="4.2" fill="${CR}" stroke="${T}" stroke-width="1.8"/><circle cx="26" cy="17" r="4.2" fill="${CR}" stroke="${T}" stroke-width="1.8"/>`,
    `<circle cx="14" cy="17.5" r="1.8" fill="${T}"/><circle cx="26" cy="17.5" r="1.8" fill="${T}"/>`,
    `<path d="M9.5 10 L16 9 M30.5 10 L24 9" stroke="${T}" stroke-width="2" stroke-linecap="round"/>`,
    `<ellipse cx="20" cy="28" rx="4" ry="5" fill="${T}"/>`,
  ].join(''),
  fogo: [
    `<path d="M20 2.5 C23 9 30 12.5 31.5 21 C33 30 27.5 37.5 20 37.5 C12.5 37.5 7 31 8.5 22.5 C9.5 17 13 14 14.5 9.5 C16.5 12.5 16.5 15 17.5 17 C19.5 12 19 7 20 2.5 Z" fill="${COR_DA_ZOEIRA.tomate}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M20 15.5 C22.5 20 26.5 22.5 26.5 28 C26.5 32.5 23.5 35 20 35 C16.5 35 13.5 32.5 13.5 28.5 C13.5 25.5 15.5 23.5 16.5 21.5 C17.5 23.5 18 24.5 18.5 25.5 C19.5 22.5 19.5 19 20 15.5 Z" fill="${COR_DA_ZOEIRA.gema}" stroke="${T}" stroke-width="1.4" stroke-linejoin="round"/>`,
    `<path d="M20 26 C21.5 28 23 29.5 23 31.5 C23 33 21.6 34 20 34 C18.4 34 17 33 17 31.5 C17 29.5 18.5 28 20 26 Z" fill="${CR}"/>`,
  ].join(''),
  olhos: [
    `<ellipse cx="13" cy="20" rx="8" ry="10.5" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
    `<ellipse cx="27" cy="20" rx="8" ry="10.5" fill="${CR}" stroke="${T}" stroke-width="2"/>`,
    `<circle cx="16" cy="21.5" r="3.8" fill="${T}"/><circle cx="30" cy="21.5" r="3.8" fill="${T}"/>`,
    `<circle cx="17.2" cy="20" r="1.2" fill="${CR}"/><circle cx="31.2" cy="20" r="1.2" fill="${CR}"/>`,
  ].join(''),
  palmas: [
    `<path d="M7 31 C4 26 5 18 9 12 C10.5 9.5 13.5 10 13.5 13 L13 17 L16 8.5 C17 6 20.5 7 20 10 L18.5 17.5 C21 16 23.5 18 22 21 L17 30.5 C14.5 35 9.5 35 7 31 Z" fill="${CR}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M33 31 C36 26 35 18 31 12 C29.5 9.5 26.5 10 26.5 13 L27 17 L24 8.5 C23 6 19.5 7 20 10 L21.5 17.5 C19 16 16.5 18 18 21 L23 30.5 C25.5 35 30.5 35 33 31 Z" fill="${CR}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`,
    `<path d="M20 2.5 V5.5 M12 4 L13.5 6.5 M28 4 L26.5 6.5" stroke="${T}" stroke-width="2" stroke-linecap="round"/>`,
  ].join(''),
  chorando: [
    ROSTO,
    `<path d="M11.5 16 Q14.5 18.5 17.5 16 M22.5 16 Q25.5 18.5 28.5 16" stroke="${T}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    `<path d="M14 30 Q20 24.5 26 30" stroke="${T}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    `<path d="M13 18.5 C11.5 22 11 25.5 13 27.5 C15 25.5 14.5 22 13 18.5 Z M27 18.5 C25.5 22 25 25.5 27 27.5 C29 25.5 28.5 22 27 18.5 Z" fill="${COR_DA_ZOEIRA.lagrima}" stroke="${T}" stroke-width="1.2"/>`,
  ].join(''),
};

/* ------------------------------------------------------------------ As peças do acerto */

/** "POF!" nas letras de carimbo do jogo, por cima de um estouro creme (o acerto do chinelo). */
function pof(): string {
  // As letras vão desenhadas aqui dentro (e não com `<use>` das letras das cartas): o símbolo fica
  // inteiro sozinho.
  const texto = 'POF!';
  const palavra = montarPalavra(texto);
  const escala = 34 / palavra.largura;
  const x0 = 30 - (palavra.largura * escala) / 2;
  const y0 = 30 - (100 * escala) / 2;
  const letras = palavra.letras
    .map((l, i) => `<path transform="translate(${(x0 + l.x * escala).toFixed(2)} ${y0.toFixed(2)}) scale(${escala.toFixed(4)})" d="${LETRAS[texto[i]!]![1]}" fill-rule="evenodd"/>`)
    .join('');
  const pontas = Array.from({ length: 10 }, (_, i) => {
    const angulo = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const raio = i % 2 ? 20 : 29;
    return `${(30 + Math.cos(angulo) * raio).toFixed(1)} ${(30 + Math.sin(angulo) * raio).toFixed(1)}`;
  });
  return `<path d="M${pontas.join(' L')} Z" fill="${CR}" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/><g fill="${T}">${letras}</g>`;
}

const PECA: Readonly<Record<PecaDoAcerto, DesenhoDaZoeira>> = {
  // A mancha vermelha do tomate no círculo da plaquinha (caixa 60 × 60).
  mancha: {
    viewBox: '0 0 60 60',
    corpo: [
      `<g fill="${COR_DA_ZOEIRA.tomate}">`,
      `<path d="M30 11 C40 10 47 17 46 26 C50 33 42 42 33 41 C23 45 14 38 15 29 C10 20 20 11 30 11 Z"/>`,
      `<circle cx="9" cy="22" r="3.2"/><circle cx="51" cy="18" r="2.6"/><circle cx="52" cy="38" r="3.4"/><circle cx="8" cy="40" r="2.4"/><circle cx="30" cy="5" r="2.2"/><circle cx="44" cy="49" r="2"/>`,
      `</g>`,
      `<path d="M24 18 Q28 15.5 33 17" stroke="${COR_DA_ZOEIRA.tomateEscuro}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>`,
    ].join(''),
  },
  // O tomate escorrendo (caixa 40 × 24): três gotas compridas.
  escorre: {
    viewBox: '0 0 40 24',
    corpo: `<g fill="${COR_DA_ZOEIRA.tomate}"><path d="M8 0 Q11 20 14 0 Z"/><path d="M17 0 Q20.5 24 24 0 Z"/><path d="M28 0 Q30.5 15 33 0 Z"/></g>`,
  },
  // A clara e a gema escorrendo (caixa 60 × 60): a gema amarelo-creme com contorno de tinta.
  gema: {
    viewBox: '0 0 60 60',
    corpo: [
      `<path d="M30 12 C41 11 49 19 47 28 C51 37 42 46 31 44 C20 48 11 40 13 30 C9 21 19 12 30 12 Z" fill="${CR}" stroke="${COR_DA_ZOEIRA.cremeBorda}" stroke-width="2"/>`,
      `<path d="M29 46 Q31 55 33 45 Z" fill="${CR}"/>`,
      `<circle cx="31" cy="28" r="9.5" fill="${COR_DA_ZOEIRA.gema}" stroke="${T}" stroke-width="1.6"/>`,
      `<path d="M27 25 Q29 23 32 23.5" stroke="${CR}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    ].join(''),
  },
  // Meia casca de ovo, com a borda quebrada (caixa 24 × 24).
  casca: {
    viewBox: '0 0 24 24',
    corpo: `<path d="M2 12 L6 9 L9 12.5 L12 8.5 L15 12.5 L18 9 L22 12 C22 18 17.5 22 12 22 C6.5 22 2 18 2 12 Z" fill="${CR}" stroke="${T}" stroke-width="1.8" stroke-linejoin="round"/>`,
  },
  // Uma pétala da flor (caixa 12 × 12).
  petala: {
    viewBox: '0 0 12 12',
    corpo: `<ellipse cx="6" cy="6" rx="5" ry="3.2" fill="${COR_DA_ZOEIRA.petala}" stroke="${T}" stroke-width="1.2"/>`,
  },
  // O estouro do chinelo, com "POF!" em letras de carimbo (caixa 60 × 60).
  pof: { viewBox: '0 0 60 60', corpo: pof() },
  // A marca de batom do beijo (caixa 40 × 40): os lábios abertos, sem contorno (é marca).
  batom: {
    viewBox: '0 0 40 40',
    corpo: [
      `<g fill="${COR_DA_ZOEIRA.batom}">`,
      `<path d="M5 19 C9 12.5 14.5 11.5 20 15 C25.5 11.5 31 12.5 35 19 C30 20.5 25 20.5 20 19.5 C15 20.5 10 20.5 5 19 Z"/>`,
      `<path d="M6 21.5 C11 23 15 23.5 20 22.5 C25 23.5 29 23 34 21.5 C30 28.5 25 31 20 31 C15 31 10 28.5 6 21.5 Z"/>`,
      `</g>`,
    ].join(''),
  },
  // O coração do beijo (caixa 24 × 24).
  coracao: {
    viewBox: '0 0 24 24',
    corpo: `<path d="M12 21 C6 16.5 2 13 2 8.5 C2 5 4.5 3 7.3 3 C9.4 3 11 4.2 12 6 C13 4.2 14.6 3 16.7 3 C19.5 3 22 5 22 8.5 C22 13 18 16.5 12 21 Z" fill="${COR_DA_ZOEIRA.batom}" stroke="${T}" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
};

/** Todos os desenhos, pelo nome. */
export const DESENHOS: Readonly<Record<Desenho, DesenhoDaZoeira>> = {
  ...(Object.fromEntries(OBJETOS.map((o) => [o, { viewBox: '0 0 40 40', corpo: OBJETO[o] }])) as Record<Objeto, DesenhoDaZoeira>),
  ...(Object.fromEntries(EMOJIS.map((e) => [e, { viewBox: '0 0 40 40', corpo: EMOJI[e] }])) as Record<Emoji, DesenhoDaZoeira>),
  ...PECA,
};

/** O id do `<symbol>` de cada desenho (prefixo próprio: não colide com as cartas). */
export function idDoDesenho(desenho: Desenho): string {
  return `tc-z-${desenho}`;
}

/** Tudo o que entra uma vez na página: um `<symbol>` por desenho. */
export function marcacaoDaZoeira(): string {
  return (Object.keys(DESENHOS) as Desenho[]).map((d) => `<symbol id="${idDoDesenho(d)}" viewBox="${DESENHOS[d].viewBox}" overflow="visible">${DESENHOS[d].corpo}</symbol>`).join('');
}

/** Um desenho pronto para pôr num elemento (o voo e o acerto, fora do React). */
export function svgDoDesenho(desenho: Desenho): string {
  return `<svg viewBox="${DESENHOS[desenho].viewBox}" aria-hidden="true" focusable="false"><use href="#${idDoDesenho(desenho)}"/></svg>`;
}
