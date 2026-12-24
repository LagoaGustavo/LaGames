/**
 * O ajudante que sorteia mesas em segundo plano, sem travar a tela.
 *
 * Casca fina: recebe o pedido, roda a busca do motor até o fim e devolve a mesa. Um pedido por vez,
 * na ordem em que chegaram, cada um com o seu id.
 */
import { terminarBusca, type Mesa } from './motor/gerador';
import { buscaDoPedido, type Pedido } from './pedido';

/** 'pronto?' só confere que o Worker está de pé (a fábrica desiste dele sem resposta em 3 s). */
export type MensagemAoWorker = 'pronto?' | { id: number; pedido: Pedido };

export type MensagemDoWorker = 'pronto' | { id: number; mesa: Mesa } | { id: number; erro: string };

// O tsconfig do app usa a biblioteca do DOM: o self do Worker vai tipado à mão.
const escopo = self as unknown as {
  onmessage: ((evento: { data: MensagemAoWorker }) => void) | null;
  postMessage(mensagem: MensagemDoWorker): void;
};

escopo.onmessage = ({ data }) => {
  if (data === 'pronto?') {
    escopo.postMessage('pronto');
    return;
  }
  try {
    escopo.postMessage({ id: data.id, mesa: terminarBusca(buscaDoPedido(data.pedido)) });
  } catch (erro) {
    escopo.postMessage({ id: data.id, erro: String(erro) });
  }
};
