/**
 * Uma carta (design 2.6 e 7.9). Memoizada: recebe só texto (`'7c'` ou `'virada'`) e estados
 * simples, e só desenha a partir das peças de cartas/pecas.ts, com `<use>`.
 *
 * - `onde="mao"`: carta aberta na mão; a manilha ganha a faixa mostarda com o apelido (a pista
 *   que não depende de cor).
 * - `onde="mesa"` (padrão): com `dupla`, o anel de 4 px por fora; a manilha ganha o filete de
 *   tinta de 2 px por fora do anel. A faixa some na carta pequena da mesa.
 * - Manilha: o ESTADO PARADO do estilo das manilhas (`estiloDaManilha`), só com CSS (truco.css),
 *   para onde não há PA: a mesa, a mão do parceiro na mão de onze, o espectador. É o desenho do
 *   movimento reduzido da mão, por dentro do contorno da carta: no Naipe vivo, só as chamas do zap
 *   saem, pela borda de cima, por cima do filete (2.5, regra 2); na Carta rara, nada sai (a moldura
 *   de metal e 1 a 4 brilhos sob o índice; o zap sem fogo). Na mesa vem por padrão (o estilo padrão); na
 *   mão, só se pedir: a própria mão usa a CartaNaMao, que desenha o efeito em camadas por fora (o
 *   PA é de componentes/manilhas/).
 * - `'virada'` (ou o que não for carta): o verso, que acompanha o estilo de mesa.
 */
import { memo, useLayoutEffect, useMemo, type CSSProperties } from 'react';
import { garantirSimbolos } from '../cartas/naPagina';
import { FORCA_DA_MANILHA, ID_DO_RECORTE, ID_DO_VERSO, face, lerCarta, naipeVermelho, type CorDaPeca } from '../cartas/pecas';
import { ESTILO_PADRAO, type EstiloDasManilhas } from '../manilhas/roteiro';
import { nomeDaCarta } from '../textos';

export type Dupla = 'azul' | 'laranja';

export interface PropsDaCarta {
  /** `'7c'`, `'Ap'`… ou `'virada'`. */
  carta: string;
  onde?: 'mao' | 'mesa';
  /** A carta é manilha nesta mão (quem sabe é a vira; a carta só desenha). */
  manilha?: boolean;
  /**
   * De que estilo é o estado parado da manilha; `null`, nenhum (na mão, só a faixa). Padrão:
   * `ESTILO_PADRAO` na mesa e `null` na mão (o parceiro e o espectador passam o estilo).
   */
  estiloDaManilha?: EstiloDasManilhas | null;
  /** Na mesa: o anel da dupla que jogou (também na carta coberta). */
  dupla?: Dupla;
  /** Largura em px; sem ela, a da mesa (`--tc-carta-mesa`) ou a que o CSS de fora der. */
  largura?: number;
  /** Rótulo para o leitor de tela; `null` quando a carta é só enfeite. Padrão: o nome da carta. */
  rotulo?: string | null;
  className?: string;
}

const COR_VERMELHA = 'var(--tc-naipe-vermelho, #c62828)';
const COR_TINTA = 'var(--tc-tinta, #1b1b1b)';
const COR_CREME = 'var(--tc-carta, #fff8ec)';
/** A classe do estado parado de cada estilo (o CSS de cada uma está em truco.css). */
const CLASSE_PARADA: Readonly<Record<EstiloDasManilhas, string>> = { 'naipe-vivo': 'tc-nv-parada', 'carta-rara': 'tc-cr-parada' };

function CartaSemMemo({ carta, onde = 'mesa', manilha = false, estiloDaManilha = onde === 'mesa' ? ESTILO_PADRAO : null, dupla, largura, rotulo, className }: PropsDaCarta) {
  useLayoutEffect(garantirSimbolos, []);
  const lida = lerCarta(carta);
  const forca = lida && manilha ? FORCA_DA_MANILHA[lida.naipe] : 0;
  const comFaixa = forca > 0 && onde === 'mao';
  const receita = useMemo(() => face(carta, { faixa: comFaixa }), [carta, comFaixa]);
  const corDoNaipe = lida && naipeVermelho(lida.naipe) ? COR_VERMELHA : COR_TINTA;
  const pintar = (cor: CorDaPeca) => (cor === 'naipe' ? corDoNaipe : cor === 'creme' ? COR_CREME : COR_TINTA);

  const classes = ['tc-carta', `tc-carta--${onde}`];
  if (forca) classes.push('tc-carta--manilha', `tc-carta--forca-${forca}`);
  if (forca && estiloDaManilha) classes.push(CLASSE_PARADA[estiloDaManilha]);
  if (dupla && onde === 'mesa') classes.push('tc-carta--anel', `tc-dupla-${dupla}`);
  if (!lida) classes.push('tc-carta--virada');
  if (className) classes.push(className);

  const nome = rotulo === undefined ? nomeDaCarta(carta, forca > 0) : rotulo;
  const estilo = largura ? ({ '--tc-w': `${largura}px` } as CSSProperties) : undefined;

  return (
    <span className={classes.join(' ')} style={estilo} role={nome ? 'img' : undefined} aria-label={nome ?? undefined} aria-hidden={nome ? undefined : true}>
      <svg viewBox="0 0 100 140" aria-hidden="true" focusable="false">
        {lida ? (
          <>
            <rect x="0.75" y="0.75" width="98.5" height="138.5" rx="8" strokeWidth="1.5" style={{ fill: COR_CREME, stroke: 'var(--tc-carta-borda, #d8cbb5)' }} />
            {receita.pecas.map((p, i) => {
              const uso = <use key={i} href={`#${p.simbolo}`} x={p.x} y={p.y} width={p.w} height={p.h} style={{ color: pintar(p.cor) }} />;
              return p.recortar ? (
                <g key={i} clipPath={`url(#${ID_DO_RECORTE})`}>
                  {uso}
                </g>
              ) : (
                uso
              );
            })}
          </>
        ) : (
          <use href={`#${ID_DO_VERSO}`} width="100" height="140" />
        )}
      </svg>
    </span>
  );
}

export const Carta = memo(CartaSemMemo);
