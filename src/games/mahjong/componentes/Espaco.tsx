/** O espaço: 4 lugares no alto da tela, para onde sobem as peças pegas da mesa. Só mostra: quem subiu não volta. */
import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react';
import type { Formacao } from '../motor/geometria';
import { ESPACOS } from '../regras';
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
}

export function Espaco({ ref, faces, formacao, espaco, dica, inerte, reduzido }: Props) {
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

  return (
    <div
      ref={raiz}
      className="mj-espaco"
      role="group"
      aria-label={`Espaço, ${espaco.length} de ${ESPACOS} lugares ocupados`}
      inert={inerte}
    />
  );
}
