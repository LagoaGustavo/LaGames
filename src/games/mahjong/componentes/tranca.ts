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
 * quem segue batendo no mesmo lugar não responder sem ver uma pergunta. `ms`: quanto dura.
 */
export function useTranca(fechada = false, insistente = false, ms = TRANCA_MS): Tranca {
  const ate = useRef<number | null>(null);
  // Vale o instante em que o dedo encostou: não o que soltou, nem aquele em que um celular lento veio cuidar dele.
  const recusado = useRef(false);
  ate.current ??= fechada ? performance.now() + ms : 0;
  return useMemo(() => {
    const trancada = (quando = performance.now()) => quando < ate.current!;
    return {
      trancar: () => {
        ate.current = performance.now() + ms;
      },
      guarda: {
        onPointerDownCapture: (ev) => {
          recusado.current = trancada(ev.timeStamp);
          if (!recusado.current) return;
          ev.stopPropagation();
          if (insistente) ate.current = performance.now() + ms;
        },
        onClickCapture: (ev) => {
          if (ev.detail && (recusado.current || trancada())) ev.stopPropagation();
          recusado.current = false;
        },
      },
    };
  }, [insistente, ms]);
}
