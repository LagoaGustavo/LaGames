/**
 * Geometria do tabuleiro 9×9 e utilidades de máscaras de bits.
 *
 * Convenções do motor (docs/jogos/sudoku-design.md, 7.2 e 7.3):
 * - Células de 0 a 80, linha por linha (célula = linha × 9 + coluna).
 * - Grade = Int8Array(81): 0 é vazio, 1 a 9 é o dígito.
 * - Máscara de dígitos = 9 bits: o dígito d é o bit (1 << (d − 1)).
 * - Unidades de 0 a 26: 0–8 linhas, 9–17 colunas, 18–26 caixas.
 *
 * Typed arrays ficam só dentro do motor; fora dele a grade viaja como texto de 81
 * caracteres ('.' para vazio), porque JSON não guarda typed arrays.
 */

/** Grade 9×9: 81 valores de 0 (vazio) a 9. */
export type Grade = Int8Array;

/** Máscara com os 9 dígitos. */
export const TODOS = 0x1ff;

/** Linha, coluna e caixa (0–8) de cada célula. */
export const LINHA = new Uint8Array(81);
export const COLUNA = new Uint8Array(81);
export const CAIXA = new Uint8Array(81);
for (let i = 0; i < 81; i++) {
  LINHA[i] = Math.floor(i / 9);
  COLUNA[i] = i % 9;
  CAIXA[i] = Math.floor(LINHA[i] / 3) * 3 + Math.floor(COLUNA[i] / 3);
}

/** As 27 unidades, cada uma com as suas 9 células em ordem crescente. */
export const UNIDADES: readonly (readonly number[])[] = (() => {
  const unidades: number[][] = [];
  for (let l = 0; l < 9; l++) unidades.push(Array.from({ length: 9 }, (_, c) => l * 9 + c));
  for (let c = 0; c < 9; c++) unidades.push(Array.from({ length: 9 }, (_, l) => l * 9 + c));
  for (let cx = 0; cx < 9; cx++) {
    const l0 = Math.floor(cx / 3) * 3;
    const c0 = (cx % 3) * 3;
    unidades.push(Array.from({ length: 9 }, (_, k) => (l0 + Math.floor(k / 3)) * 9 + c0 + (k % 3)));
  }
  return unidades;
})();

/** As 3 unidades de uma célula: [linha, coluna, caixa], já com o deslocamento (0–26). */
export function unidadesDe(celula: number): [number, number, number] {
  return [LINHA[celula], 9 + COLUNA[celula], 18 + CAIXA[celula]];
}

const MATRIZ_DE_VIZINHOS = new Uint8Array(81 * 81);

/** Os 20 vizinhos de cada célula (mesma linha, coluna ou caixa), em ordem crescente. */
export const VIZINHOS: readonly (readonly number[])[] = (() => {
  const todos: number[][] = [];
  for (let i = 0; i < 81; i++) {
    const deste: number[] = [];
    for (let j = 0; j < 81; j++) {
      if (i !== j && (LINHA[i] === LINHA[j] || COLUNA[i] === COLUNA[j] || CAIXA[i] === CAIXA[j])) {
        deste.push(j);
        MATRIZ_DE_VIZINHOS[i * 81 + j] = 1;
      }
    }
    todos.push(deste);
  }
  return todos;
})();

/** As duas células se enxergam (mesma linha, coluna ou caixa, e não são a mesma). */
export function saoVizinhos(a: number, b: number): boolean {
  return MATRIZ_DE_VIZINHOS[a * 81 + b] === 1;
}

/* ------------------------------------------------------------ Máscaras */

const BITS = new Uint8Array(512);
for (let m = 1; m < 512; m++) BITS[m] = BITS[m >> 1] + (m & 1);

/** Quantos dígitos há na máscara (0 a 9). */
export function contarBits(mascara: number): number {
  return BITS[mascara & TODOS];
}

/** O bit do dígito d (1 a 9). */
export function bit(digito: number): number {
  return 1 << (digito - 1);
}

/** O dígito (1 a 9) de uma máscara com um bit só. */
export function digitoDoBit(b: number): number {
  return 32 - Math.clz32(b);
}

/** Os dígitos da máscara, em ordem crescente. */
export function digitosDe(mascara: number): number[] {
  const digitos: number[] = [];
  for (let d = 1; d <= 9; d++) if (mascara & bit(d)) digitos.push(d);
  return digitos;
}

/* ---------------------------------------------------- Texto ↔ grade */

/**
 * Lê uma grade de 81 caracteres: '1'–'9' são dígitos; '.' ou '0' são vazios.
 * Espaços e quebras de linha são ignorados. Qualquer outra coisa é erro.
 */
export function lerGrade(texto: string): Grade {
  const limpo = texto.replace(/\s+/g, '');
  if (limpo.length !== 81) throw new Error(`A grade precisa de 81 caracteres (veio ${limpo.length}).`);
  const grade = new Int8Array(81);
  for (let i = 0; i < 81; i++) {
    const ch = limpo[i];
    if (ch >= '1' && ch <= '9') grade[i] = ch.charCodeAt(0) - 48;
    else if (ch !== '.' && ch !== '0') throw new Error(`Caractere inválido na grade: "${ch}".`);
  }
  return grade;
}

/** A grade como texto de 81 caracteres, com '.' nos vazios. */
export function textoDaGrade(grade: Grade): string {
  let texto = '';
  for (let i = 0; i < 81; i++) texto += grade[i] ? String(grade[i]) : '.';
  return texto;
}

/* ---------------------------------------------------- Conferências */

/**
 * Só valores de 0 a 9 e nenhum dígito repetido em nenhuma das 27 unidades (vazios não
 * contam). Um valor fora de 0–9 (grade montada fora do lerGrade) já torna a grade inválida.
 */
export function ehConsistente(grade: Grade): boolean {
  if (grade.length !== 81) return false;
  for (const unidade of UNIDADES) {
    let vistos = 0;
    for (const i of unidade) {
      const v = grade[i];
      if (v === 0) continue;
      if (v < 0 || v > 9) return false;
      const b = bit(v);
      if (vistos & b) return false;
      vistos |= b;
    }
  }
  return true;
}

/** Cheia e sem repetição: uma solução válida. */
export function estaCompleta(grade: Grade): boolean {
  return grade.every((v) => v > 0) && ehConsistente(grade);
}

/** Quantas células preenchidas. */
export function contarPistas(grade: Grade): number {
  let n = 0;
  for (let i = 0; i < 81; i++) if (grade[i]) n++;
  return n;
}
