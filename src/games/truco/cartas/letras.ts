/**
 * O alfabeto "tipo de madeira" do Truco (design 2.6 a 2.8): as letras do logo Carimbo
 * (prototipos/truco/gerar-logos.py) e as que faltavam para os gritos, os apelidos das manilhas
 * e os índices das cartas. Sem fonte: cada letra é um polígono numa caixa de 100 de altura,
 * com serifas retas.
 *
 * Puro (sem DOM): o Vitest confere que toda palavra fixa do jogo tem as suas letras.
 */

/** Largura e desenho (`d`, preenchido com `evenodd`) de cada letra, numa caixa de 100 de altura. */
export const LETRAS: Readonly<Record<string, readonly [largura: number, d: string]>> = {
  // ---- as do logo (iguais às do gerar-logos.py) ----
  T: [84, 'M0 0 H84 V34 H72 V24 H55 V88 H64 V100 H20 V88 H29 V24 H12 V34 H0 Z'],
  R: [84, 'M0 0 H52 C72 0 82 13 82 31 C82 46 74 55 61 59 L84 88 V100 H58 L36 62 H28 V88 H36 V100 H0 V88 H6 V12 H0 Z M28 22 V42 H50 C56 42 59 38 59 32 C59 26 56 22 50 22 Z'],
  U: [84, 'M0 0 H34 V12 H28 V62 C28 73 33 78 42 78 C51 78 56 73 56 62 V12 H50 V0 H84 V12 H78 V64 C78 88 64 100 42 100 C20 100 6 88 6 64 V12 H0 Z'],
  C: [80, 'M80 34 H56 C54 25 49 21 42 21 C32 21 27 31 27 50 C27 69 32 79 42 79 C49 79 54 75 56 66 H80 C77 88 63 100 42 100 C16 100 2 82 2 50 C2 18 16 0 42 0 C63 0 77 12 80 34 Z'],
  O: [84, 'M42 0 C68 0 82 18 82 50 C82 82 68 100 42 100 C16 100 2 82 2 50 C2 18 16 0 42 0 Z M42 21 C32 21 27 31 27 50 C27 69 32 79 42 79 C52 79 57 69 57 50 C57 31 52 21 42 21 Z'],
  '!': [28, 'M2 0 H26 L22 68 H6 Z M3 78 H25 V100 H3 Z'],

  // ---- as que faltavam (design 2.8): S, E, I, N, V, D, Z, A, M, F, H, L, P ----
  S: [80, 'M78 32 H55 C54 24 49 20 41 20 C33 20 28 24 28 30 C28 37 35 40 46 43 C68 49 80 58 80 73 C80 91 64 100 41 100 C17 100 3 88 1 66 H25 C26 76 32 80 41 80 C50 80 55 77 55 71 C55 64 48 61 36 58 C15 52 3 44 3 28 C3 10 18 0 41 0 C62 0 76 11 78 32 Z'],
  E: [76, 'M0 0 H76 V34 H62 V22 H30 V39 H56 V61 H30 V78 H62 V66 H76 V100 H0 V88 H6 V12 H0 Z'],
  I: [40, 'M0 0 H40 V12 H32 V88 H40 V100 H0 V88 H8 V12 H0 Z'],
  N: [88, 'M0 0 H30 L58 54 V12 H52 V0 H88 V12 H82 V100 H60 L30 44 V88 H36 V100 H0 V88 H6 V12 H0 Z'],
  V: [86, 'M0 0 H36 V12 H30 L43 64 L56 12 H50 V0 H86 V12 H80 L56 100 H30 L6 12 H0 Z'],
  D: [84, 'M0 0 H44 C70 0 84 18 84 50 C84 82 70 100 44 100 H0 V88 H6 V12 H0 Z M30 22 V78 H42 C53 78 59 69 59 50 C59 31 53 22 42 22 Z'],
  Z: [76, 'M2 0 H76 V18 L34 78 H56 V64 H76 V100 H0 V82 L42 22 H22 V36 H2 Z'],
  A: [88, 'M0 88 H6 L32 0 H56 L82 88 H88 V100 H52 V88 H58 L54 74 H34 L30 88 H36 V100 H0 Z M38 56 H50 L44 32 Z'],
  M: [100, 'M0 0 H30 L50 52 L70 0 H100 V12 H94 V88 H100 V100 H64 V88 H70 V44 L56 80 H44 L30 44 V88 H36 V100 H0 V88 H6 V12 H0 Z'],
  F: [72, 'M0 0 H72 V34 H58 V22 H30 V42 H54 V64 H30 V88 H38 V100 H0 V88 H6 V12 H0 Z'],
  H: [88, 'M0 0 H36 V12 H30 V39 H58 V12 H52 V0 H88 V12 H82 V88 H88 V100 H52 V88 H58 V61 H30 V88 H36 V100 H0 V88 H6 V12 H0 Z'],
  L: [72, 'M0 0 H36 V12 H30 V78 H58 V64 H72 V100 H0 V88 H6 V12 H0 Z'],
  P: [80, 'M0 0 H50 C70 0 80 13 80 33 C80 53 70 66 50 66 H30 V88 H38 V100 H0 V88 H6 V12 H0 Z M30 22 V44 H48 C54 44 57 40 57 33 C57 26 54 22 48 22 Z'],

  // ---- figuras e números dos índices (design 2.6: o 6 fechado e o 7 de barra reta) ----
  Q: [86, 'M42 0 C68 0 82 18 82 50 C82 67 78 80 70 89 L86 100 H58 L52 96 C49 99 46 100 42 100 C16 100 2 82 2 50 C2 18 16 0 42 0 Z M42 21 C32 21 27 31 27 50 C27 69 32 79 42 79 C52 79 57 69 57 50 C57 31 52 21 42 21 Z'],
  J: [64, 'M14 0 H64 V12 H58 V66 C58 88 47 100 28 100 C10 100 0 90 0 72 V62 H24 V70 C24 77 27 80 31 80 C35 80 36 77 36 70 V12 H14 Z'],
  K: [88, 'M0 0 H36 V12 H30 V42 L56 12 H50 V0 H86 V12 H80 L52 44 L82 88 H88 V100 H50 V88 H56 L37 60 L30 68 V88 H36 V100 H0 V88 H6 V12 H0 Z'],
  '2': [76, 'M4 32 C6 11 20 0 40 0 C61 0 74 12 74 30 C74 46 64 56 46 68 L36 76 H54 V66 H76 V100 H2 V82 L34 56 C45 47 50 40 50 32 C50 25 46 21 39 21 C32 21 28 25 27 32 Z'],
  '3': [76, 'M3 30 C5 11 19 0 39 0 C60 0 73 10 73 26 C73 37 67 45 58 49 C69 53 75 62 75 73 C75 90 60 100 39 100 C17 100 3 89 1 69 H25 C26 76 31 80 39 80 C47 80 51 76 51 70 C51 63 46 59 37 59 H31 V40 H37 C45 40 49 37 49 30 C49 24 45 20 39 20 C32 20 28 24 27 30 Z'],
  '4': [82, 'M44 0 H70 V60 H82 V80 H70 V88 H78 V100 H38 V88 H46 V80 H0 V62 Z M46 60 V32 L26 60 Z'],
  '5': [76, 'M8 0 H72 V22 H30 L29 36 C33 34 38 33 43 33 C62 33 76 46 76 66 C76 87 61 100 39 100 C18 100 4 89 2 70 H26 C27 77 32 80 39 80 C47 80 52 75 52 67 C52 59 47 54 39 54 C33 54 29 57 27 61 H4 Z'],
  '6': [78, 'M74 26 H50 C49 22 45 20 41 20 C32 20 27 29 27 42 C32 38 38 36 45 36 C63 36 76 49 76 68 C76 88 61 100 40 100 C16 100 2 82 2 52 C2 19 17 0 42 0 C60 0 71 9 74 26 Z M40 56 C32 56 27 61 27 68 C27 75 32 80 40 80 C48 80 52 75 52 68 C52 61 48 56 40 56 Z'],
  '7': [74, 'M0 0 H74 V20 L44 100 H18 L46 22 H22 V34 H0 Z'],

  // ---- sinais ----
  '-': [36, 'M0 40 H36 V60 H0 Z'],
  ' ': [34, ''],
};

/** O til do Ã (MÃO DE ONZE): desenhado acima da caixa, de y = -26 a -2, sobre a largura do A. */
export const TIL = 'M14 -8 C20 -22 30 -24 44 -16 C53 -11 58 -12 64 -20 L74 -14 C68 -1 58 2 44 -6 C34 -12 27 -12 22 -3 Z';

/** Espaço entre duas letras (a mesma do logo). */
export const ESPACO = 12;

/** Id do `<symbol>` de cada letra (ver pecas.ts). O Ã usa o A e o til por cima. */
export function idDaLetra(letra: string): string {
  if (letra === '!') return 'tc-l-excl';
  if (letra === '-') return 'tc-l-hifen';
  return `tc-l-${letra}`;
}
export const ID_DO_TIL = 'tc-l-til';

/** Uma letra posta numa palavra: o símbolo e onde ele fica (caixa de 100 de altura). */
export interface LetraPosta {
  simbolo: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Uma palavra montada: a caixa inteira (`topo` negativo quando tem til) e as letras. */
export interface PalavraMontada {
  largura: number;
  topo: number;
  altura: number;
  letras: LetraPosta[];
}

/** As letras que o alfabeto não tem (para os testes e para avisar cedo). */
export function letrasQueFaltam(texto: string): string[] {
  return [...new Set([...texto.toUpperCase()].map(semTil).filter((l) => LETRAS[l] === undefined))];
}

function semTil(letra: string): string {
  return letra === 'Ã' ? 'A' : letra;
}

/**
 * Monta uma palavra fixa (TRUCO!, MÃO DE ONZE, PICA-FUMO...) em caixa alta. Letra que falta
 * vira espaço (o teste das palavras do jogo garante que isso nunca acontece).
 */
export function montarPalavra(texto: string): PalavraMontada {
  const letras: LetraPosta[] = [];
  let x = 0;
  let temTil = false;
  const caracteres = [...texto.toUpperCase()];
  caracteres.forEach((original, i) => {
    const letra = semTil(original);
    const [largura] = LETRAS[letra] ?? LETRAS[' ']!;
    if (letra !== ' ' && LETRAS[letra]) {
      letras.push({ simbolo: idDaLetra(letra), x, y: 0, largura, altura: 100 });
    }
    if (original === 'Ã') {
      temTil = true;
      letras.push({ simbolo: ID_DO_TIL, x, y: -26, largura, altura: 26 });
    }
    x += largura + (i < caracteres.length - 1 ? ESPACO : 0);
  });
  const topo = temTil ? -26 : 0;
  return { largura: x, topo, altura: 100 - topo, letras };
}

/** As palavras fixas que o jogo escreve com estas letras (gritos, avisos e apelidos). */
export const PALAVRAS_DO_JOGO = [
  'TRUCO!',
  'SEIS!',
  'NOVE!',
  'DOZE!',
  'ACEITO!',
  'CORRO',
  'CORREU',
  'CORRERAM',
  'MÃO DE ONZE',
  'MÃO DE FERRO',
  'ZAP',
  'COPAS',
  'ESPADILHA',
  'PICA-FUMO',
] as const;
