/**
 * O desafio do dia: o mesmo em todos os celulares na mesma data. A data é a LOCAL do celular, em
 * texto 'AAAA-MM-DD'. Nada aqui lê o relógio.
 */
import type { Acervo, Letras } from './acervo';
import { montar, primeiro } from './gerador';
import type { Grade } from './grade';
import { criarSorteio, hash32 } from './sorteio';

/** Entra na semente: mudar o gerador ou o sorteio obriga a subir, com data de início. */
export const GERADOR = 1;

/** O primeiro desafio: dá para jogar os dias passados a partir daqui. */
export const PRIMEIRO_DIA = '2026-12-24';

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A data local. Nunca toISOString: em UTC o dia troca às 21h no Brasil. */
export function dataLocal(quando: Date): string {
  const dois = (v: number) => String(v).padStart(2, '0');
  return `${String(quando.getFullYear()).padStart(4, '0')}-${dois(quando.getMonth() + 1)}-${dois(quando.getDate())}`;
}

export function diasDoMes(ano: number, mes: number): number {
  if (mes === 2) return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

/** Uma data que existe no calendário. */
export function ehData(texto: unknown): texto is string {
  const p = typeof texto === 'string' ? FORMATO.exec(texto) : null;
  if (!p) return false;
  const [ano, mes, dia] = [Number(p[1]), Number(p[2]), Number(p[3])];
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDoMes(ano, mes);
}

/** Dias corridos desde 1/3/0000: vizinhos no calendário têm números vizinhos. */
export function diaCorrido(data: string): number {
  const [ano, mes, dia] = data.split('-').map(Number);
  const a = mes > 2 ? ano : ano - 1;
  const m = (mes + 9) % 12;
  return 365 * a + Math.floor(a / 4) - Math.floor(a / 100) + Math.floor(a / 400) + Math.floor((153 * m + 2) / 5) + dia - 1;
}

export interface Medida {
  letras: Letras;
  quantas: number;
}

const MEDIDAS: readonly Medida[] = [
  { letras: 6, quantas: 6 },
  { letras: 6, quantas: 8 },
  { letras: 7, quantas: 8 },
];

/** Quantas letras e palavras tem um dia, sem montar a partida. */
export function medidaDoDia(data: string): Medida {
  return MEDIDAS[hash32(`ciranda-medida:${data}`) % MEDIDAS.length];
}

export interface Desafio extends Medida {
  data: string;
  grade: Grade;
  ordem: string;
}

/**
 * As rodas saem de uma lista embaralhada uma vez só, e cada dia corrido pega a sua: nenhuma volta antes
 * de a lista acabar. Com 6 letras, as duas medidas usam a mesma lista, a das rodas que aguentam 8.
 */
export function desafioDoDia(acervo: Acervo, data: string): Desafio {
  const medida = medidaDoDia(data);
  const { letras, quantas } = medida;
  const fila = criarSorteio(hash32(`ciranda-rodas:${GERADOR}:${acervo.versao}:${letras}`)).embaralhar([...acervo.comMedida(letras, 8)]);
  const roda = acervo.roda(fila[diaCorrido(data) % fila.length]);
  return { ...medida, data, ...primeiro((volta) => montar(roda, quantas, hash32(`ciranda-dia:${GERADOR}:${acervo.versao}:${data}:${volta}`))) };
}
