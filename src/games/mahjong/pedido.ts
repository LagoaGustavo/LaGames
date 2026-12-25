/** O pedido de uma mesa. O Worker e a tela montam a busca por aqui: por isso os dois dão a mesma mesa. */
import { mulberry32 } from './motor/aleatorio';
import { criarBuscaDoDia } from './motor/desafio';
import { formacaoPorId } from './motor/formacoes';
import { criarBusca, type Busca } from './motor/gerador';
import { ALGORITMO, type Nivel } from './motor/niveis';

/** O nível de toda mesa livre: cada desenho aparece só 2 vezes. */
export const NIVEL_LIVRE: Nivel = 'facil';

/** Uma mesa livre, na versão mais nova do sorteio, ou a de um dia ('AAAA-MM-DD'), na versão dele. */
export type Pedido = { formacao: string; semente: number } | { data: string };

export function buscaDoPedido(pedido: Pedido): Busca {
  if ('data' in pedido) return criarBuscaDoDia(pedido.data);
  const formacao = formacaoPorId(pedido.formacao);
  if (!formacao) throw new Error(`Formação desconhecida: "${pedido.formacao}".`);
  return criarBusca(formacao, NIVEL_LIVRE, mulberry32(pedido.semente), ALGORITMO);
}
