/**
 * As peças das cartas (design 2.6 e 7.9): cada desenho vira um `<symbol>` (naipes, letras dos
 * índices e dos apelidos, as 3 figuras, o verso, a faixa e os olhos do selo) e cada uma das 40
 * faces é uma receita de `<use>` sobre essas peças. Assim as cartas pesam pouco: o desenho de um
 * naipe existe uma vez, por mais cartas que haja na tela. (O fogo do zap não é peça daqui: é do
 * estilo Naipe vivo, em componentes/manilhas/; a Carta rara não tem fogo.)
 *
 * Sem JSX e sem DOM: os testes conferem as receitas em Node.
 * A carta é texto de 2 caracteres, posto + naipe (`'7c'`, `'Ap'`), como no motor (design 7.3).
 */
import { DONO_DO_BAR, FAIXA, GARCOM, NAIPES_SVG, OLHOS_DO_SELO, SAMBISTA, VERSO } from './desenhos';
import { ID_DO_TIL, LETRAS, TIL, idDaLetra, montarPalavra } from './letras';
import { DEFS_DA_TINTA } from './tinta';

export type Posto = '4' | '5' | '6' | '7' | 'Q' | 'J' | 'K' | 'A' | '2' | '3';
export type Naipe = 'o' | 'e' | 'c' | 'p';

/** Ordem comum dos postos (e o ciclo da vira) e a dos naipes entre manilhas (design 7.3). */
export const POSTOS: readonly Posto[] = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
export const NAIPES: readonly Naipe[] = ['o', 'e', 'c', 'p'];

/** As 40 cartas, na ordem dos postos e, dentro de cada posto, ouros, espadas, copas, paus. */
export const CARTAS: readonly string[] = POSTOS.flatMap((posto) => NAIPES.map((naipe) => `${posto}${naipe}`));

/** Lê `'7c'` → posto e naipe; `null` para o que não for carta (inclusive `'virada'`). */
export function lerCarta(carta: string): { posto: Posto; naipe: Naipe } | null {
  if (carta.length !== 2) return null;
  const posto = carta[0] as Posto;
  const naipe = carta[1] as Naipe;
  return POSTOS.includes(posto) && NAIPES.includes(naipe) ? { posto, naipe } : null;
}

/** Copas e ouros em vermelho; espadas e paus em tinta. */
export function naipeVermelho(naipe: Naipe): boolean {
  return naipe === 'c' || naipe === 'o';
}

/** A força da manilha pelo naipe: 1 pica-fumo (ouros) … 4 zap (paus). */
export const FORCA_DA_MANILHA: Readonly<Record<Naipe, 1 | 2 | 3 | 4>> = { o: 1, e: 2, c: 3, p: 4 };

/** O apelido de cada manilha, escrito na faixa mostarda da carta aberta (design 2.6). */
export const APELIDO_DA_MANILHA: Readonly<Record<Naipe, string>> = { p: 'ZAP', c: 'COPAS', e: 'ESPADILHA', o: 'PICA-FUMO' };

/* ------------------------------------------------------------------ Símbolos */

export interface Simbolo {
  id: string;
  viewBox: string;
  /** O desenho, em texto SVG (vira o miolo do `<symbol>`). */
  corpo: string;
}

export const ID_DO_NAIPE: Readonly<Record<Naipe, string>> = { o: 'tc-n-o', e: 'tc-n-e', c: 'tc-n-c', p: 'tc-n-p' };
export const ID_DA_FIGURA = { J: 'tc-fig-garcom', Q: 'tc-fig-sambista', K: 'tc-fig-dono' } as const;
export const ID_DO_VERSO = 'tc-verso';
export const ID_DA_FAIXA = 'tc-faixa';
export const ID_DOS_OLHOS = 'tc-olhos';

const simbolosDasLetras: Simbolo[] = Object.entries(LETRAS)
  .filter(([letra]) => letra !== ' ')
  .map(([letra, [largura, d]]) => ({
    id: idDaLetra(letra),
    viewBox: `0 0 ${largura} 100`,
    corpo: `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`,
  }));

export const SIMBOLOS: readonly Simbolo[] = [
  ...NAIPES.map((naipe) => ({ id: ID_DO_NAIPE[naipe], viewBox: '-50 -50 100 100', corpo: `<g fill="currentColor">${NAIPES_SVG[naipe]}</g>` })),
  ...simbolosDasLetras,
  { id: ID_DO_TIL, viewBox: `0 -26 ${LETRAS.A![0]} 26`, corpo: `<path d="${TIL}" fill="currentColor"/>` },
  { id: ID_DA_FIGURA.J, viewBox: '0 0 100 140', corpo: GARCOM },
  { id: ID_DA_FIGURA.Q, viewBox: '0 0 100 140', corpo: SAMBISTA },
  { id: ID_DA_FIGURA.K, viewBox: '0 0 100 140', corpo: DONO_DO_BAR },
  { id: ID_DO_VERSO, viewBox: '0 0 100 140', corpo: VERSO },
  { id: ID_DA_FAIXA, viewBox: '0 0 94 17', corpo: FAIXA },
  { id: ID_DOS_OLHOS, viewBox: '0 0 40 24', corpo: OLHOS_DO_SELO },
];

/** Recorte com a forma da carta (cantos de 8% da largura), para as figuras não passarem da borda. */
export const ID_DO_RECORTE = 'tc-recorte-carta';

/** Tudo o que entra uma vez na página: os símbolos, o recorte da carta e a tinta falhada. */
export function marcacaoDosSimbolos(): string {
  const simbolos = SIMBOLOS.map((s) => `<symbol id="${s.id}" viewBox="${s.viewBox}" overflow="visible">${s.corpo}</symbol>`).join('');
  const recorte = `<clipPath id="${ID_DO_RECORTE}"><rect width="100" height="140" rx="8"/></clipPath>`;
  return `<defs>${recorte}${DEFS_DA_TINTA}</defs>${simbolos}`;
}

/* ------------------------------------------------------------------ Faces */

/** De que cor a peça é pintada (quem desenha troca pelo token: naipe vermelho ou tinta). */
export type CorDaPeca = 'naipe' | 'tinta' | 'creme';

/** Uma peça da face: um símbolo posto na caixa da carta (100 × 140). */
export interface Peca {
  simbolo: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cor: CorDaPeca;
  /** Só as figuras: recortadas pela forma da carta. */
  recortar?: boolean;
}

export interface Face {
  carta: string;
  /** Os símbolos que a face usa (sem repetir). */
  usos: string[];
  pecas: Peca[];
}

const naipeEm = (naipe: Naipe, cx: number, cy: number, tamanho: number, cor: CorDaPeca = 'naipe'): Peca => ({
  simbolo: ID_DO_NAIPE[naipe],
  x: cx - tamanho / 2,
  y: cy - tamanho / 2,
  w: tamanho,
  h: tamanho,
  cor,
});

/** Índice único, no canto de cima à esquerda: valor = 30% da largura, naipe = 20% (design 2.6). */
function indice(posto: Posto, naipe: Naipe): Peca[] {
  const [largura] = LETRAS[posto]!;
  const altura = 30;
  const w = (largura * altura) / 100;
  return [
    { simbolo: idDaLetra(posto), x: 6, y: 6, w, h: altura, cor: 'naipe' },
    naipeEm(naipe, 16.5, 50, 20),
  ];
}

/** Miolo de pips clássicos (colunas à direita do índice). Com a faixa, tudo sobe um pouco. */
function pips(posto: Posto, naipe: Naipe, faixa: boolean): Peca[] {
  const [cima, meio, baixo] = faixa ? [40, 73, 104] : [42, 82, 122];
  const sete = faixa ? 56 : 62;
  const posicoes: Partial<Record<Posto, [number, number][]>> = {
    '2': [[65, cima], [65, baixo]],
    '3': [[65, cima], [65, meio], [65, baixo]],
    '4': [[50, cima], [80, cima], [50, baixo], [80, baixo]],
    '5': [[50, cima], [80, cima], [65, meio], [50, baixo], [80, baixo]],
    '6': [[50, cima], [80, cima], [50, meio], [80, meio], [50, baixo], [80, baixo]],
    '7': [[50, cima], [80, cima], [65, sete], [50, meio], [80, meio], [50, baixo], [80, baixo]],
  };
  if (posto === 'A') return [naipeEm(naipe, 60, faixa ? 80 : 86, faixa ? 50 : 58)];
  const lista = posicoes[posto];
  if (lista) return lista.map(([x, y]) => naipeEm(naipe, x, y, 21));
  return figura(posto as 'J' | 'Q' | 'K', naipe);
}

/** As figuras de meio corpo: o desenho e o naipe que a pessoa traz (no peito, no avental, na fita). */
function figura(posto: 'J' | 'Q' | 'K', naipe: Naipe): Peca[] {
  const corpo: Peca = { simbolo: ID_DA_FIGURA[posto], x: 0, y: 0, w: 100, h: 140, cor: 'naipe', recortar: true };
  if (posto === 'K') return [corpo, naipeEm(naipe, 62, 128, 14), naipeEm(naipe, 62, 61.2, 4.6, 'tinta')];
  return [corpo, naipeEm(naipe, 62, 128, 12, 'creme')];
}

/** A faixa mostarda com o apelido, em letras de carimbo (só na carta aberta da mão). */
function faixa(naipe: Naipe): Peca[] {
  const palavra = montarPalavra(APELIDO_DA_MANILHA[naipe]);
  const escala = Math.min(11 / 100, 86 / palavra.largura);
  const x0 = 50 - (palavra.largura * escala) / 2;
  const y0 = 126.5 - (100 * escala) / 2;
  return [
    { simbolo: ID_DA_FAIXA, x: 3, y: 118, w: 94, h: 17, cor: 'tinta' },
    ...palavra.letras.map((l): Peca => ({ simbolo: l.simbolo, x: x0 + l.x * escala, y: y0 + l.y * escala, w: l.largura * escala, h: l.altura * escala, cor: 'tinta' })),
  ];
}

/**
 * A receita de uma face. `faixa`: a carta é manilha e está aberta na mão (design 2.6). Carta
 * inválida dá a face vazia (quem desenha mostra o verso).
 */
export function face(carta: string, opcoes: { faixa?: boolean } = {}): Face {
  const lida = lerCarta(carta);
  if (!lida) return { carta, usos: [], pecas: [] };
  const { posto, naipe } = lida;
  const comFaixa = opcoes.faixa === true;
  const pecas = [...pips(posto, naipe, comFaixa), ...indice(posto, naipe), ...(comFaixa ? faixa(naipe) : [])];
  return { carta, usos: [...new Set(pecas.map((p) => p.simbolo))], pecas };
}

/** As 40 faces, sem a faixa de manilha. */
export function faces(): Face[] {
  return CARTAS.map((carta) => face(carta));
}
