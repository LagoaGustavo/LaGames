/**
 * O bloco do carimbo dos gritos, parado (design 2.7): tinta com borda áspera de gravura, letras
 * desenhadas, tinta falhada (máscara estática, sem filtro) e, embaixo, a faixa de tinta com o
 * nome de quem gritou, na cor da dupla e com a forma. A entrada com tranco, o véu e o tremor
 * são da etapa 7 (Carimbo.tsx), que usa este bloco.
 *
 * O mostarda nunca diz de quem é (2.5, regra 1): o bloco é sempre tinta, creme e mostarda; a
 * dupla só aparece na faixa do nome.
 */
import { useLayoutEffect, useMemo } from 'react';
import { garantirSimbolos } from '../cartas/naPagina';
import { montarPalavra } from '../cartas/letras';
import { COR } from '../cartas/desenhos';
import { MASCARA_DE_TINTA, MASCARA_DE_TINTA_FORTE, bordaAspera } from '../cartas/tinta';
import type { Dupla } from './Carta';
import { Forma } from './Forma';
import { LetrasDaPalavra } from './Palavra';

export type Grito = 'TRUCO!' | 'SEIS!' | 'NOVE!' | 'DOZE!' | 'ACEITO!' | 'CORRO' | 'CORREU' | 'CORRERAM' | 'MÃO DE ONZE' | 'MÃO DE FERRO';

interface Estilo {
  fundo: string;
  /** CORRO / CORREU: só o contorno sobre um papel quase sumido (tinta de tinta sobre a mesa escura não se leria). */
  fundoApagado?: boolean;
  letras: string;
  /** Contorno do bloco (ACEITO! e CORRO). */
  borda?: string;
  /** Filete de dentro, a 13 da borda. */
  filete?: string;
  /** Filete creme em volta das letras (DOZE!). */
  contornoDasLetras?: string;
  /** Carimbos meio apagados atrás (SEIS! bate por cima de um; NOVE!, de dois). */
  atras: number;
  falhaForte?: boolean;
  /** Faixa estreita no topo (mão de onze e de ferro). */
  faixa?: boolean;
  sangra?: boolean;
}

const ESTILOS: Record<Grito, Estilo> = {
  'TRUCO!': { fundo: COR.tinta, letras: COR.creme, filete: COR.creme, atras: 0 },
  'SEIS!': { fundo: COR.tinta, letras: COR.creme, filete: COR.creme, atras: 1 },
  'NOVE!': { fundo: COR.tinta, letras: COR.mostarda, filete: COR.mostarda, atras: 2 },
  'DOZE!': { fundo: COR.tinta, letras: COR.mostarda, filete: COR.creme, contornoDasLetras: COR.creme, atras: 0, sangra: true },
  'ACEITO!': { fundo: COR.creme, letras: COR.tinta, borda: COR.tinta, atras: 0 },
  CORRO: { fundo: COR.creme, fundoApagado: true, letras: COR.tinta, borda: COR.tinta, atras: 0, falhaForte: true },
  CORREU: { fundo: COR.creme, fundoApagado: true, letras: COR.tinta, borda: COR.tinta, atras: 0, falhaForte: true },
  // A dupla da mão de onze que correu ([11]): o mesmo carimbo do CORREU.
  CORRERAM: { fundo: COR.creme, fundoApagado: true, letras: COR.tinta, borda: COR.tinta, atras: 0, falhaForte: true },
  'MÃO DE ONZE': { fundo: COR.tinta, letras: COR.creme, atras: 0, faixa: true },
  'MÃO DE FERRO': { fundo: COR.tinta, letras: COR.creme, atras: 0, faixa: true },
};

function sementeDe(texto: string): number {
  let h = 7;
  for (const letra of texto) h = (h * 31 + letra.charCodeAt(0)) | 0;
  return Math.abs(h % 997) + 1;
}

export interface PropsDoBloco {
  grito: Grito;
  /** Quem gritou (a faixa some sem nome, como no MÃO DE ONZE). */
  nome?: string;
  dupla?: Dupla;
  /** Giro do bloco em graus (o TRUCO! sorteia entre −8 e +8 na etapa 7; o DOZE! fica em 0). */
  giro?: number;
  semente?: number;
  className?: string;
}

export function BlocoDeCarimbo({ grito, nome, dupla, giro = 0, semente, className }: PropsDoBloco) {
  useLayoutEffect(garantirSimbolos, []);
  const estilo = ESTILOS[grito];
  const desenho = useMemo(() => {
    const palavra = montarPalavra(grito);
    const s = semente ?? sementeDe(grito);
    const folga = estilo.faixa ? 26 : 36;
    const respiro = estilo.faixa ? 22 : 30;
    const bw = palavra.largura + folga * 2;
    const bh = palavra.altura + respiro * 2;
    const margem = 14 + estilo.atras * 12;
    return {
      palavra,
      bw,
      bh,
      margem,
      x: margem,
      y: margem,
      largura: bw + margem * 2,
      altura: bh + margem * 2,
      bloco: bordaAspera(margem, margem, bw, bh, 16, estilo.faixa ? 3 : 5, s),
      sombra: bordaAspera(margem + 6, margem + 8, bw, bh, 16, 5, s + 2),
      filete: bordaAspera(margem + 13, margem + 13, bw - 26, bh - 26, 18, 2.5, s + 5),
      atras: Array.from({ length: estilo.atras }, (_, i) => bordaAspera(margem - 12 * (i + 1), margem - 9 * (i + 1), bw, bh, 16, 5, s + 11 * (i + 1))),
      letrasX: margem + folga,
      letrasY: margem + respiro - palavra.topo,
    };
  }, [grito, semente, estilo]);

  const classes = ['tc-carimbo', `tc-carimbo--${estilo.faixa ? 'faixa' : 'bloco'}`];
  if (estilo.sangra) classes.push('tc-carimbo--sangra');
  if (className) classes.push(className);
  const mascara = `url(#${estilo.falhaForte ? MASCARA_DE_TINTA_FORTE : MASCARA_DE_TINTA})`;
  const meio = { x: desenho.largura / 2, y: desenho.altura / 2 };

  return (
    <span className={classes.join(' ')} role="img" aria-label={nome ? `${grito} ${nome}` : grito}>
      <svg viewBox={`0 0 ${desenho.largura} ${desenho.altura}`} aria-hidden="true" focusable="false">
        <g transform={`rotate(${giro} ${meio.x} ${meio.y})`}>
          {desenho.atras.map((d, i) => (
            <path key={i} d={d} fill={COR.tinta} opacity={0.32 - i * 0.1} transform={`rotate(${i % 2 ? 4 : -5} ${meio.x} ${meio.y})`} />
          ))}
          {!estilo.fundoApagado && <path d={desenho.sombra} fill="#000" opacity="0.25" />}
          <g mask={mascara}>
            <path d={desenho.bloco} fill={estilo.fundo} fillOpacity={estilo.fundoApagado ? 0.72 : undefined} stroke={estilo.borda} strokeWidth={estilo.borda ? 8 : undefined} strokeLinejoin="round" />
            {estilo.filete && <path d={desenho.filete} fill="none" stroke={estilo.filete} strokeWidth="5" />}
            <g style={{ color: estilo.letras }} stroke={estilo.contornoDasLetras} strokeWidth={estilo.contornoDasLetras ? 6 : undefined} paintOrder="stroke">
              <LetrasDaPalavra texto={grito} x={desenho.letrasX} y={desenho.letrasY} />
            </g>
          </g>
        </g>
      </svg>
      {nome && (
        <span className={`tc-carimbo-nome${dupla ? ` tc-dupla-${dupla}` : ''}`}>
          {dupla && <Forma dupla={dupla} />}
          {nome}
        </span>
      )}
    </span>
  );
}
