/** Os acertos rumo à meta da corrida (design 7.4): a trilha que enche, e o "3 de 10" no alto da partida. */
import type { Ref } from 'react';
import { usePulso } from '../ganchos';
import { progresso } from '../textos';

/** Enche da esquerda para a direita; cheia, é a meta. Zero: só o caminho. */
export function Trilha({ certas, meta, ref }: { certas: number; meta: number; ref?: Ref<HTMLElement> }) {
  return (
    <span className="pl-trilha">
      <i ref={ref} style={{ transform: `translateX(${(certas / meta - 1) * 100}%)` }} />
    </span>
  );
}

/** `cheio`: o que já encheu. É para a ponta dele que voa a barra de cada acerto. */
export function Progresso({ certas, meta, cheio, reduzido }: { certas: number; meta: number; cheio: Ref<HTMLElement>; reduzido: boolean }) {
  const elemento = usePulso<HTMLSpanElement>(certas, reduzido);
  return (
    <span ref={elemento} className="pl-progresso">
      {progresso(certas, meta)}
      <Trilha certas={certas} meta={meta} ref={cheio} />
    </span>
  );
}
