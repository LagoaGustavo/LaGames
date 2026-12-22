/**
 * Uma palavra fixa no alfabeto "tipo de madeira" (design 2.8): TRUCO!, SEIS!, ACEITO!, MÃO DE
 * ONZE... Cada letra é um `<use>` das peças; a cor vem de `color` (CSS). A altura vem de
 * `--tc-palavra-altura` (padrão 1em) ou da prop `altura`.
 */
import { useLayoutEffect, useMemo, type CSSProperties } from 'react';
import { garantirSimbolos } from '../cartas/naPagina';
import { montarPalavra } from '../cartas/letras';

/** As letras de uma palavra, como `<use>`, para entrar dentro de outro `<svg>` (o carimbo). */
export function LetrasDaPalavra({ texto, x = 0, y = 0, escala = 1 }: { texto: string; x?: number; y?: number; escala?: number }) {
  const palavra = useMemo(() => montarPalavra(texto), [texto]);
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      {palavra.letras.map((l, i) => (
        <use key={i} href={`#${l.simbolo}`} x={l.x} y={l.y} width={l.largura} height={l.altura} />
      ))}
    </g>
  );
}

export function Palavra({ texto, altura, className, rotulo }: { texto: string; altura?: number; className?: string; rotulo?: string | null }) {
  useLayoutEffect(garantirSimbolos, []);
  const palavra = useMemo(() => montarPalavra(texto), [texto]);
  const estilo = altura ? ({ '--tc-palavra-altura': `${(altura * palavra.altura) / 100}px` } as CSSProperties) : undefined;
  const nome = rotulo === undefined ? texto : rotulo;
  return (
    <svg
      className={className ? `tc-palavra ${className}` : 'tc-palavra'}
      viewBox={`-4 ${palavra.topo - 4} ${palavra.largura + 8} ${palavra.altura + 8}`}
      style={estilo}
      role={nome ? 'img' : undefined}
      aria-label={nome ?? undefined}
      aria-hidden={nome ? undefined : true}
      focusable="false"
    >
      <g fill="currentColor">
        <LetrasDaPalavra texto={texto} />
      </g>
    </svg>
  );
}
