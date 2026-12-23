/**
 * A data de hoje como o celular a vê, para os jogos que têm "do dia".
 *
 * Cópia da `dataLocal` do Sudoku (src/games/sudoku/motor/diario.ts), que continua com a dele: o
 * teste de pureza do motor exige que ela esteja lá.
 */

/** A data local no formato 'AAAA-MM-DD', com zeros. Nunca toISOString (UTC troca o dia às 21h no Brasil). */
export function dataLocal(quando: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${String(quando.getFullYear()).padStart(4, '0')}-${dois(quando.getMonth() + 1)}-${dois(quando.getDate())}`;
}
