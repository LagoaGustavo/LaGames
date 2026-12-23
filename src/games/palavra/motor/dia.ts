/**
 * O dia da palavra do dia: contas com datas 'AAAA-MM-DD', sem horas. Por isso o horário de verão e o
 * fuso não atrapalham. Nada aqui lê o relógio: quem chama passa a data (src/core/data.ts).
 *
 * Também roda no Node, nos scripts de ferramentas/palavra/: não pode importar nada.
 */

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;
const UM_DIA_MS = 86_400_000;

const emTexto = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Quantos dias desde 1/1/1970, ou null se a data não existe (2027-02-29) ou não está no formato. */
function numeroDaData(data: string): number | null {
  const partes = FORMATO.exec(data);
  if (!partes) return null;
  // Date.UTC é só aritmética de calendário: não olha o relógio nem o fuso.
  const ms = Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  return emTexto(ms) === data ? ms / UM_DIA_MS : null;
}

function exigirNumero(data: string): number {
  const numero = numeroDaData(data);
  if (numero === null) throw new Error(`Data fora do formato AAAA-MM-DD: "${data}".`);
  return numero;
}

export function dataValida(data: unknown): data is string {
  return typeof data === 'string' && numeroDaData(data) !== null;
}

/** De uma data à outra, em dias (negativo se `ate` vem antes). */
export function diasEntre(de: string, ate: string): number {
  return exigirNumero(ate) - exigirNumero(de);
}

/** A data `dias` depois (ou antes, se negativo). */
export function somarDias(data: string, dias: number): string {
  return emTexto((exigirNumero(data) + dias) * UM_DIA_MS);
}

/**
 * A posição da data num calendário de `total` palavras que começou em `primeiroDia`. Acabou, recomeça;
 * antes do começo (celular com a data errada), conta de trás para a frente.
 */
export function posicaoDoDia(data: string, primeiroDia: string, total: number): number {
  return ((diasEntre(primeiroDia, data) % total) + total) % total;
}
