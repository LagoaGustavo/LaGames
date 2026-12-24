import type { CSSProperties } from 'react';
import { DESENHOS } from '../desenhos';
import { mioloDaPeca } from './peca';

interface Props {
  /** O id do desenho. */
  id: string;
  /** Onde fica, em larguras e alturas de peça. Sem isto, segue a linha. */
  em?: readonly [x: number, y: number];
  jeito?: 'escolhida' | 'presa';
}

/** Uma peça fora da mesa, só de enfeite. */
export function PecaSolta({ id, em, jeito }: Props) {
  const estilo: CSSProperties | undefined = em && { left: `calc(var(--w) * ${em[0]})`, top: `calc(var(--h) * ${em[1]})` };
  const miolo = mioloDaPeca(DESENHOS.findIndex((d) => d.id === id));
  return <span className={`mj-peca mj-solta${jeito ? ` mj-${jeito}` : ''}`} style={estilo} dangerouslySetInnerHTML={{ __html: miolo }} />;
}
