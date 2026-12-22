/**
 * A lousa do placar (design 2.9): moldura de madeira, uma coluna por dupla com o risco de giz no
 * meio, a SUA dupla à esquerda (para quem assiste, a azul). Em cada coluna: a forma e os nomes
 * curtos na cor da dupla, o número grande e os riscos de giz em grupos de 5 (quatro em pé e um
 * cortando). Em 320 px, só a forma, a cor e o número. A lousa e a moldura seguem o estilo de mesa
 * (2.3) pelas variáveis do .tc. Tocar nela (o placar por extenso) entra na etapa 6.
 *
 * Etapa 8: na mão de onze, o 11 de quem está nela ganha um círculo de giz (na de ferro, os dois);
 * no fim da partida, a lousa grande no meio da tela, com a dupla vencedora sublinhada a giz duas
 * vezes ([13]).
 *
 * Etapa 11 (5.2, 5.3): os tentos que chegam se desenham a giz, um risco a cada 90 ms, no ponto do
 * giz da mão que fechou (`giz`, de roteiro.ts: o mesmo em todos os celulares); quem chega atrasado
 * demais vê os riscos prontos. Movimento reduzido: aparecem de uma vez (o som do giz continua).
 */
import { useLayoutEffect, useRef } from 'react';
import { COR_DA_DUPLA } from '../consultas';
import { desenharGiz } from '../efeitos';
import { outraDupla, type Dupla } from '../motor/placar';
import { ATRASO_MAXIMO_MS } from '../anuncios';
import { ENTRE_RISCOS_MS } from '../roteiro';
import { Forma } from './Forma';

/** Os riscos de giz de `n` tentos (até 12), em grupos de 5; 24 px por grupo, 20 de altura. Um `path` por risco (cada um se desenha sozinho). */
function Riscos({ n }: { n: number }) {
  const riscos: string[] = [];
  for (let i = 0; i < Math.min(n, 12); i++) {
    const grupo = Math.floor(i / 5);
    const j = i % 5;
    const x = 3 + grupo * 24;
    riscos.push(j < 4 ? `M${x + j * 5} ${2 + (j % 2)}L${x + j * 5 + 0.8} 20` : `M${x - 3} 16L${x + 19} 5`);
  }
  return (
    <svg className="tc-lousa-riscos" viewBox="0 0 72 22" aria-hidden="true" focusable="false">
      {riscos.map((d, i) => (
        <path key={i} d={d} pathLength={1} />
      ))}
    </svg>
  );
}

/** O círculo de giz em volta do 11 da mão de onze: uma volta à mão, que não fecha certinho. */
function CirculoDeGiz() {
  return (
    <svg className="tc-lousa-circulo" viewBox="0 0 60 40" aria-hidden="true" focusable="false">
      <path d="M33 4C47 3 57 10 56 20C55 31 43 37 29 36C14 35 4 28 5 18C6 9 17 4 30 5C38 5 44 7 47 10" />
    </svg>
  );
}

/** O sublinhado duplo a giz embaixo do número da dupla vencedora (2.9). */
function SublinhadoDeGiz() {
  return (
    <svg className="tc-lousa-sublinhado" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M3 4C28 2 62 3 97 5M6 11C34 9 66 10 94 12" />
    </svg>
  );
}

export interface PropsDaLousa {
  placar: readonly [number, number];
  /** A dupla da coluna da esquerda (a minha). */
  esquerda: Dupla;
  /** "Ana·Bia" de cada dupla (pelo número da dupla). */
  nomes: readonly [string, string];
  /** "Placar: Ana e Bia 7, Caio e Duda 4". */
  rotulo: string;
  pequena?: boolean;
  /** As duplas na mão de onze (o 11 ganha o círculo de giz). */
  onze?: readonly Dupla[];
  /** No fim da partida: a lousa grande, com a vencedora sublinhada duas vezes. */
  vencedora?: Dupla | null;
  grande?: boolean;
  /** Os tentos da mão que fechou, a desenhar a giz daqui a `esperaMs` (roteiro.ts, `gizDaLousa`). */
  giz?: { n: number; dupla: Dupla; tentos: number; esperaMs: number } | null;
  reduzido?: boolean;
}

/**
 * Os riscos novos de cada dupla se desenham a giz quando o placar sobe com a mão que fechou (uma
 * vez por mão: o `n` do evento). Subiu sem ela (quem recarrega, quem chega), os riscos já estão lá.
 */
function useGizNovo(placar: readonly [number, number], giz: PropsDaLousa['giz'], reduzido: boolean) {
  const colunas = useRef<(HTMLDivElement | null)[]>([null, null]);
  const antes = useRef(placar);
  const feito = useRef<number | null>(null);
  useLayoutEffect(() => {
    const anterior = antes.current;
    antes.current = placar;
    if (!giz || feito.current === giz.n || giz.esperaMs < -ATRASO_MAXIMO_MS) return;
    const de = anterior[giz.dupla];
    if (placar[giz.dupla] <= de) return;
    feito.current = giz.n;
    const riscos = [...(colunas.current[giz.dupla]?.querySelectorAll('.tc-lousa-riscos path') ?? [])].slice(de);
    desenharGiz(riscos, Math.max(0, giz.esperaMs), ENTRE_RISCOS_MS, reduzido);
  });
  return colunas;
}

export function Lousa({ placar, esquerda, nomes, rotulo, pequena, onze = [], vencedora = null, grande = false, giz = null, reduzido = false }: PropsDaLousa) {
  const colunas = useGizNovo(placar, giz, reduzido);
  const coluna = (dupla: Dupla) => (
    <div
      className={`tc-lousa-coluna tc-dupla-${COR_DA_DUPLA[dupla]}${vencedora === dupla ? ' tc-lousa-coluna--vencedora' : ''}`}
      ref={(el) => {
        colunas.current[dupla] = el;
      }}
    >
      {!pequena && (
        <span className="tc-lousa-nomes">
          <Forma dupla={COR_DA_DUPLA[dupla]} />
          <span>{nomes[dupla]}</span>
        </span>
      )}
      <span className="tc-lousa-conta">
        {pequena && <Forma dupla={COR_DA_DUPLA[dupla]} />}
        <span className="tc-lousa-numero">
          {placar[dupla]}
          {onze.includes(dupla) && <CirculoDeGiz />}
          {vencedora === dupla && <SublinhadoDeGiz />}
        </span>
        {!pequena && <Riscos n={placar[dupla]} />}
      </span>
    </div>
  );
  const classes = ['tc-lousa'];
  if (pequena) classes.push('tc-lousa--pequena');
  if (grande) classes.push('tc-lousa--grande');
  return (
    <div className={classes.join(' ')} role="img" aria-label={rotulo}>
      {coluna(esquerda)}
      <span className="tc-lousa-meio" aria-hidden="true" />
      {coluna(outraDupla(esquerda))}
    </div>
  );
}
