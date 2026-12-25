/**
 * O desafio do dia: o mesmo em todos os celulares na mesma data. A data é a LOCAL do celular, em texto
 * 'AAAA-MM-DD' (src/core/data.ts). Dela saem a versão do sorteio e a semente; os três primeiros sorteios escolhem
 * tamanho, nível e formação, e a busca da mesa segue com o mesmo sorteador. Nada aqui lê o relógio.
 */
import { hash32, mulberry32 } from './aleatorio';
import type { Formacao } from './geometria';
import { criarBusca, type Busca } from './gerador';
import { VERSOES, regrasDaVersao, type Nivel, type Versao } from './niveis';

/** O primeiro desafio: dá para jogar os dias passados a partir daqui. */
export const PRIMEIRO_DIA = '2026-12-24';

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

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

/** A versão do sorteio que vale numa data. Antes da primeira linha da tabela, vale a primeira. */
export function versaoDe(data: string, tabela: readonly Pick<Versao, 'versao' | 'desde'>[] = VERSOES): number {
  let vale = tabela[0];
  for (const linha of tabela) if (linha.desde <= data) vale = linha;
  return vale.versao;
}

export function sementeDoDia(data: string, tabela: readonly Versao[] = VERSOES): number {
  if (!ehData(data)) throw new Error(`Data fora do formato AAAA-MM-DD: "${data}".`);
  return hash32(`mahjong-diario:${versaoDe(data, tabela)}:${data}`);
}

function comecar(data: string, tabela: readonly Versao[]) {
  const sorteio = mulberry32(sementeDoDia(data, tabela));
  const um = <T>(lista: readonly T[]) => lista[Math.floor(sorteio() * lista.length)];
  const versao = versaoDe(data, tabela);
  const { tamanhos, niveis, formacoes } = regrasDaVersao(versao);
  const tamanho = um(tamanhos);
  const nivel = um(niveis);
  const formacao = um(formacoes[tamanho]);
  return { formacao, nivel, versao, sorteio };
}

/** A formação (que diz o tamanho) e o nível de um dia, sem gerar a mesa. */
export function sorteioDoDia(data: string, tabela: readonly Versao[] = VERSOES): { formacao: Formacao; nivel: Nivel } {
  const { formacao, nivel } = comecar(data, tabela);
  return { formacao, nivel };
}

export function criarBuscaDoDia(data: string, tabela: readonly Versao[] = VERSOES): Busca {
  const { formacao, nivel, sorteio, versao } = comecar(data, tabela);
  return criarBusca(formacao, nivel, sorteio, versao);
}
