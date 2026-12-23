/**
 * O ajudante que gera fases em segundo plano, sem travar a tela.
 *
 * Casca fina: recebe o pedido, roda a busca do motor até o fim e devolve a fase. Um pedido por vez,
 * na ordem em que chegaram, cada um com o seu id. Importa só do motor/.
 */
import { criarBuscaDoDia } from './motor/desafio';
import { codificar, type Tamanho } from './motor/geometria';
import { criarBusca, terminarBusca } from './motor/gerador';
import type { Nivel } from './motor/niveis';

/** Uma fase livre (tamanho, nível e semente) ou a do dia (a data local, 'AAAA-MM-DD'). */
export type PedidoAoWorker = { id: number; n: Tamanho; nivel: Nivel; semente: number } | { id: number; data: string };

/** 'pronto?' só confere que o Worker está de pé (a fábrica desiste dele sem resposta em 3 s). */
export type MensagemAoWorker = 'pronto?' | PedidoAoWorker;

export interface FaseDoWorker {
  id: number;
  fase: string;
  n: Tamanho;
  nivel: Nivel;
}

export type MensagemDoWorker = 'pronto' | FaseDoWorker | { id: number; erro: string };

// O tsconfig do app usa a biblioteca do DOM: o self do Worker vai tipado à mão.
const escopo = self as unknown as {
  onmessage: ((evento: { data: MensagemAoWorker }) => void) | null;
  postMessage(mensagem: MensagemDoWorker): void;
};

escopo.onmessage = ({ data: pedido }) => {
  if (pedido === 'pronto?') {
    escopo.postMessage('pronto');
    return;
  }
  try {
    const busca = 'data' in pedido ? criarBuscaDoDia(pedido.data) : criarBusca(pedido.n, pedido.nivel, pedido.semente);
    const { n, nivel, solucao } = terminarBusca(busca);
    escopo.postMessage({ id: pedido.id, fase: codificar(n, solucao), n, nivel });
  } catch (erro) {
    escopo.postMessage({ id: pedido.id, erro: String(erro) });
  }
};
