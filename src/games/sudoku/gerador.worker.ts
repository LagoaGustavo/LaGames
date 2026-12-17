/**
 * O ajudante que gera puzzles em segundo plano, sem travar a tela (design 7.6).
 *
 * Casca fina: recebe o pedido, roda a busca do motor até o fim e devolve o puzzle. Um
 * pedido por vez, na ordem em que chegaram; cada um com o seu id. Importa só do motor/.
 */
import { criarBuscaDoDia } from './motor/diario';
import { criarBusca, terminarBusca } from './motor/gerador';
import type { Metricas } from './motor/gerador';
import type { Nivel } from './motor/tecnicas';

/** Um puzzle livre (nível e semente) ou o do dia (a data local, 'AAAA-MM-DD'). */
export type PedidoAoWorker = { id: number; nivel: Nivel; semente: number } | { id: number; data: string };

/** 'pronto?' só confere que o Worker está de pé (a fábrica desiste dele sem resposta em 3 s). */
export type MensagemAoWorker = 'pronto?' | PedidoAoWorker;

export interface PuzzleDoWorker {
  id: number;
  pistas: string;
  solucao: string;
  nivel: Nivel;
  metricas: Metricas;
  /** Quanto a busca levou, medido dentro do Worker. */
  ms: number;
}

export type MensagemDoWorker = 'pronto' | PuzzleDoWorker | { id: number; erro: string };

// O tsconfig do app usa a biblioteca do DOM: o self do Worker vai tipado à mão.
const escopo = self as unknown as {
  onmessage: ((evento: MessageEvent<MensagemAoWorker>) => void) | null;
  postMessage(mensagem: MensagemDoWorker): void;
};

escopo.onmessage = ({ data: pedido }) => {
  if (pedido === 'pronto?') {
    escopo.postMessage('pronto');
    return;
  }
  try {
    const inicio = performance.now();
    const busca = 'data' in pedido ? criarBuscaDoDia(pedido.data) : criarBusca(pedido.nivel, pedido.semente);
    const { pistas, solucao, nivel, metricas } = terminarBusca(busca);
    escopo.postMessage({ id: pedido.id, pistas, solucao, nivel, metricas, ms: performance.now() - inicio });
  } catch (erro) {
    escopo.postMessage({ id: pedido.id, erro: String(erro) });
  }
};
