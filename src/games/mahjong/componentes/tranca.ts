/**
 * O segundo toque de um toque duplo não aperta o que apareceu embaixo do dedo. O teclado não espera: o clique dele
 * não vem de um toque (`detail` 0). O do leitor de tela é igual ao do dedo, e espera também.
 */
import { useMemo, useRef, type MouseEvent, type PointerEvent } from 'react';

export const TRANCA_MS = 400;

export interface Tranca {
  trancar(): void;
  /** Vai no elemento que fica sem responder. */
  guarda: { onPointerDownCapture(ev: PointerEvent): void; onClickCapture(ev: MouseEvent): void };
}

/**
 * `fechada`: já nasce trancada, para o que acaba de aparecer. `insistente`: cada toque recusado recomeça a espera, para
 * quem segue batendo no mesmo lugar não responder sem ver uma pergunta.
 */
export function useTranca(fechada = false, insistente = false): Tranca {
  const ate = useRef<number | null>(null);
  // O clique vale pelo instante em que o dedo encostou, não pelo que soltou.
  const recusado = useRef(false);
  ate.current ??= fechada ? performance.now() + TRANCA_MS : 0;
  return useMemo(() => {
    const trancada = () => performance.now() < ate.current!;
    return {
      trancar: () => {
        ate.current = performance.now() + TRANCA_MS;
      },
      guarda: {
        onPointerDownCapture: (ev) => {
          recusado.current = trancada();
          if (!recusado.current) return;
          ev.stopPropagation();
          if (insistente) ate.current = performance.now() + TRANCA_MS;
        },
        onClickCapture: (ev) => {
          if (ev.detail && (recusado.current || trancada())) ev.stopPropagation();
          recusado.current = false;
        },
      },
    };
  }, [insistente]);
}
