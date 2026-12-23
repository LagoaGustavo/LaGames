/**
 * O desafio do dia: o mesmo em todos os celulares na mesma data. A data é a LOCAL do celular, em
 * texto 'AAAA-MM-DD'. Dela sai a semente; os dois primeiros sorteios escolhem o tamanho (6×6 a 9×9)
 * e o nível, e o resto da geração segue com o mesmo sorteador. Nada aqui lê o relógio.
 */
import { hash32, mulberry32 } from './aleatorio';
import { buscaComSorteio, type Busca } from './gerador';
import type { Tamanho } from './geometria';
import { ALGORITMO, NIVEIS, type Nivel } from './niveis';

/** O primeiro desafio: dá para jogar os dias passados a partir daqui. */
export const PRIMEIRO_DIA = '2026-12-22';

const TAMANHOS_DO_DIA: readonly Tamanho[] = [6, 7, 8, 9];
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A data local 'AAAA-MM-DD'. Nunca toISOString (UTC troca o dia às 21h no Brasil). */
export function dataLocal(quando: Date): string {
  const dois = (v: number) => String(v).padStart(2, '0');
  return `${String(quando.getFullYear()).padStart(4, '0')}-${dois(quando.getMonth() + 1)}-${dois(quando.getDate())}`;
}

/** Uma data que existe no calendário. */
export function ehData(texto: unknown): texto is string {
  const p = typeof texto === 'string' ? FORMATO.exec(texto) : null;
  if (!p) return false;
  const [ano, mes, dia] = [Number(p[1]), Number(p[2]), Number(p[3])];
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDoMes(ano, mes);
}

export function diasDoMes(ano: number, mes: number): number {
  if (mes === 2) return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

export function sementeDoDia(data: string): number {
  if (!ehData(data)) throw new Error(`Data fora do formato AAAA-MM-DD: "${data}".`);
  return hash32(`connect-diario:${ALGORITMO}:${data}`);
}

function comecar(data: string) {
  const sorteio = mulberry32(sementeDoDia(data));
  const n = TAMANHOS_DO_DIA[Math.floor(sorteio() * TAMANHOS_DO_DIA.length)];
  const nivel = NIVEIS[Math.floor(sorteio() * NIVEIS.length)];
  return { n, nivel, sorteio };
}

/** O tamanho e o nível de um dia, sem gerar a fase. */
export function sorteioDoDia(data: string): { n: Tamanho; nivel: Nivel } {
  const { n, nivel } = comecar(data);
  return { n, nivel };
}

export function criarBuscaDoDia(data: string): Busca {
  const { n, nivel, sorteio } = comecar(data);
  return buscaComSorteio(n, nivel, sorteio);
}
