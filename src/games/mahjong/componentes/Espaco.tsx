/** O espaço: 4 lugares no alto da tela, para onde sobem as peças pegas da mesa. Tocar numa a devolve. */
import { useImperativeHandle, useLayoutEffect, useRef, type MouseEvent, type PointerEvent, type Ref } from 'react';
import type { Formacao } from '../motor/geometria';
import { ESPACOS } from '../regras';
import { DUPLO_NO_ESPACO, repetido, type Encosto } from '../toque';
import { EspacoNaTela } from './espacoNaTela';

export interface ControleDoEspaco {
  /** Não coube: treme e fica marcado por um instante. */
  negar(): void;
  /** Onde fica o lugar k na tela, de 0 a 3. */
  caixa(k: number): DOMRect;
  /** Os três seguintes são da Mesa, que anima o voo: chamar junto com a mudança. */
  pousar(i: number, emMs: number): void;
  escorregarDepois(ms: number): void;
  balancar(): void;
}

interface Props {
  ref: Ref<ControleDoEspaco>;
  faces: readonly number[];
  formacao: Formacao;
  /** Os lugares das peças guardadas, na ordem em que entraram. */
  espaco: readonly number[];
  /** O lugar da peça guardada que está na dica, ou -1. */
  dica: number;
  inerte: boolean;
  reduzido: boolean;
  aoDevolver(i: number): void;
}

export function Espaco({ ref, faces, formacao, espaco, dica, inerte, reduzido, aoDevolver }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const naTela = useRef<EspacoNaTela>(null);
  const agora = useRef({ reduzido, dica });
  useLayoutEffect(() => {
    agora.current = { reduzido, dica };
  }, [reduzido, dica]);

  useLayoutEffect(() => {
    const novo = new EspacoNaTela(raiz.current!);
    naTela.current = novo;
    return () => novo.desmontar();
  }, [formacao]);
  useLayoutEffect(() => {
    naTela.current!.mostrar({ faces, espaco, dica }, agora.current.reduzido);
  }, [formacao, faces, espaco, dica]);

  useImperativeHandle(
    ref,
    () => ({
      negar: () => naTela.current!.negar(agora.current.reduzido),
      caixa: (k) => naTela.current!.caixa(k),
      pousar: (i, emMs) => naTela.current!.pousar(i, emMs, agora.current.reduzido),
      escorregarDepois: (ms) => naTela.current!.escorregarDepois(ms),
      balancar: () => naTela.current!.balancar(agora.current.dica),
    }),
    [],
  );

  const pecaDe = (alvo: EventTarget) => Number((alvo as Element).closest<HTMLElement>('.mj-peca')?.dataset.i ?? -1);
  /** Quem encosta já foi atendido: o clique do fim do toque não vale de novo. */
  const encosta = useRef(false);
  const ultimo = useRef<Encosto>({ x: 0, y: 0, quando: -Infinity });
  const encostar = (ev: PointerEvent) => {
    encosta.current = true;
    const i = pecaDe(ev.target);
    if (ev.button || i < 0) return;
    const este = { x: ev.clientX, y: ev.clientY, quando: ev.timeStamp };
    if (repetido(ultimo.current, este, DUPLO_NO_ESPACO)) return;
    // Só o que valeu conta: quem esvazia o espaço batendo no mesmo lugar segue devolvendo.
    ultimo.current = este;
    aoDevolver(i);
  };
  /** O teclado, e o leitor de tela que só clica. */
  const clicar = (ev: MouseEvent) => {
    const i = pecaDe(ev.target);
    if (i >= 0 && !(ev.detail && encosta.current)) aoDevolver(i);
  };

  return (
    <div
      ref={raiz}
      className="mj-espaco"
      role="group"
      aria-label={`Espaço, ${espaco.length} de ${ESPACOS} lugares ocupados`}
      inert={inerte}
      onPointerDown={encostar}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={clicar}
      onKeyDown={(ev) => {
        if (ev.repeat && ev.key === 'Enter') ev.preventDefault(); // Enter segurado devolve uma vez só
      }}
    />
  );
}
