/** O pedido de uma mesa. O Worker e a tela montam a busca por aqui: por isso os dois dão a mesma mesa. */
import { mulberry32 } from './motor/aleatorio';
import { criarBuscaDoDia } from './motor/desafio';
import { formacaoPorId } from './motor/formacoes';
import { criarBusca, type Busca } from './motor/gerador';
import { ALGORITMO, type Nivel } from './motor/niveis';

/** Uma mesa livre, na versão mais nova do sorteio, ou a de um dia ('AAAA-MM-DD'), na versão dele. */
export type Pedido = { formacao: string; nivel: Nivel; semente: number } | { data: string };

export function buscaDoPedido(pedido: Pedido): Busca {
  if ('data' in pedido) return criarBuscaDoDia(pedido.data);
  const formacao = formacaoPorId(pedido.formacao);
  if (!formacao) throw new Error(`Formação desconhecida: "${pedido.formacao}".`);
  return criarBusca(formacao, pedido.nivel, mulberry32(pedido.semente), ALGORITMO);
}
