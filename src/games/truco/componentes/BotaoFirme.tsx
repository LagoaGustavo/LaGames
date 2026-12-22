/**
 * O botão de toque firme dos gritos (design [8]): TRUCO! / SEIS! / NOVE! / DOZE! (redondo, no
 * canto do polegar) e ACEITO · CORRO · aumentar (largos, no painel da resposta). Segurar enche o
 * anel em 0,15 s e o grito sai; soltar antes ou roçar não faz nada. Quem decide é a máquina pura
 * de toqueFirme.ts; aqui ficam os ponteiros, o relógio e o anel.
 *
 * - **Toques** (7.1): `touch-action: none`, sem seleção nem menu do toque longo, e o ponteiro
 *   preso ao botão (o dedo que sai do botão continua contando, e roçar desiste).
 * - **Teclado e leitor de tela:** Enter e Espaço disparam na hora, e o `click` com `detail === 0`
 *   (o do TalkBack) também. O `click` de dedo (`detail ≥ 1`) não faz nada: só o anel vale.
 * - **Depois do grito**, o anel fica cheio (e o redondo diz "gritando…") até a tela reiniciar o
 *   botão (`reinicio` mudou: a mesa mudou ou a sala recusou) ou o tempo de espera passar.
 * - **O clique fantasma** (etapa 12): o grito sai com o dedo ainda no botão; se a mesa muda antes de o
 *   dedo soltar (o painel da resposta sai, o TRUCO! some), o toque cai no que ficou embaixo (o 😀, a
 *   minha plaquinha) e abriria a fileira ou a roda. O clique que vem logo depois de soltar esse dedo
 *   não vale (`engolirCliqueFantasma`).
 * - **Com confirmação** (`confirmar`, a opção "Mostrar a mão sem segurar", etapa 12): sem anel, um
 *   toque (ou Enter, Espaço, o clique do leitor de tela: o `click` de sempre) pede a confirmação à
 *   tela, que chama `disparar` se a pessoa confirmar; daí em diante, igual (o anel cheio, "gritando…").
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { DURACAO_DO_TOQUE_FIRME_MS, PARADO, avancarToque, type EventoDoToque, type ToqueFirme } from '../toqueFirme';

/** Sem resposta da sala neste tempo, o botão volta ao começo (como a jogada otimista). */
const ESPERA_DO_GRITO_MS = 6_000;

/** Depois de o dedo do grito soltar, o clique que o navegador manda até este tempo (ms) não vale. */
const CLIQUE_FANTASMA_MS = 400;
/** Se o dedo não soltar neste tempo, a guarda do clique fantasma desiste (ms). */
const GUARDA_DO_FANTASMA_MS = 10_000;

/**
 * O grito saiu com o dedo `dedo` ainda na tela: o clique que o navegador manda quando ele soltar (no que
 * estiver embaixo dele então, já que o botão pode ter sumido) não chega a ninguém.
 */
function engolirCliqueFantasma(dedo: number): void {
  let soltouEm = -1;
  const limpar = () => {
    window.removeEventListener('pointerup', aoSoltar, true);
    window.removeEventListener('pointercancel', aoSoltar, true);
    window.removeEventListener('click', aoClicar, true);
    clearTimeout(guarda);
  };
  const aoSoltar = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId !== dedo) return;
    soltouEm = performance.now();
    window.removeEventListener('pointerup', aoSoltar, true);
    window.removeEventListener('pointercancel', aoSoltar, true);
    clearTimeout(guarda);
    guarda = setTimeout(limpar, CLIQUE_FANTASMA_MS);
  };
  const aoClicar = (ev: MouseEvent) => {
    if (soltouEm < 0 || performance.now() - soltouEm > CLIQUE_FANTASMA_MS) return;
    ev.preventDefault();
    ev.stopPropagation();
    limpar();
  };
  let guarda = setTimeout(limpar, GUARDA_DO_FANTASMA_MS);
  window.addEventListener('pointerup', aoSoltar, true);
  window.addEventListener('pointercancel', aoSoltar, true);
  window.addEventListener('click', aoClicar, true);
}

/** O anel do botão redondo: um círculo de raio 36 numa caixa de 78. */
const RAIO_DO_ANEL = 36;
/**
 * O anel enche só com `transform` (5.3; o `stroke-dashoffset` é só do giz): duas meias-voltas, cada
 * uma recortada na sua metade da caixa, giram para dentro dela, a da direita e depois a da esquerda.
 */
const MEIA_DA_DIREITA = `M39 ${39 - RAIO_DO_ANEL} A${RAIO_DO_ANEL} ${RAIO_DO_ANEL} 0 0 1 39 ${39 + RAIO_DO_ANEL}`;
const MEIA_DA_ESQUERDA = `M39 ${39 + RAIO_DO_ANEL} A${RAIO_DO_ANEL} ${RAIO_DO_ANEL} 0 0 1 39 ${39 - RAIO_DO_ANEL}`;

export interface PropsDoBotaoFirme {
  /** O grito saiu (o anel encheu, Enter/Espaço, ou o clique do leitor de tela). */
  aoDisparar: () => void;
  /** Soltou antes de o anel encher (a tela lembra "Toque firme para gritar."). */
  aoCedo?: () => void;
  /** Mudou: o botão volta ao começo (a mesa mudou, a sala recusou). */
  reinicio?: unknown;
  /** Outro botão do painel já respondeu: este não aperta. */
  desligado?: boolean;
  forma: 'redondo' | 'largo';
  rotulo: string;
  className?: string;
  /** O que o redondo mostra com o anel cheio, até a mesa mudar ("gritando…"). */
  disparado?: ReactNode;
  /**
   * Um toque e confirmação, sem anel ("Mostrar a mão sem segurar"): o clique chama `confirmar` com a
   * função que dispara o grito (a tela a chama se a pessoa confirmar).
   */
  confirmar?: (disparar: () => void) => void;
  children: ReactNode;
}

export function BotaoFirme({ aoDisparar, aoCedo, reinicio, desligado = false, forma, rotulo, className, disparado, confirmar, children }: PropsDoBotaoFirme) {
  const toque = useRef<ToqueFirme>(PARADO);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fase, setFase] = useState<ToqueFirme['fase']>('parado');
  const avisos = useRef({ aoDisparar, aoCedo });
  useLayoutEffect(() => {
    avisos.current = { aoDisparar, aoCedo };
  });

  const pararRelogio = () => {
    if (relogio.current !== null) clearTimeout(relogio.current);
    relogio.current = null;
  };

  const passo = useCallback((evento: EventoDoToque) => {
    const antes = toque.current;
    const { toque: novo, efeitos } = avancarToque(antes, evento);
    toque.current = novo;
    setFase(novo.fase);
    for (const efeito of efeitos) {
      if (efeito.tipo === 'encher' || efeito.tipo === 'conferir') {
        pararRelogio();
        const ms = efeito.tipo === 'encher' ? DURACAO_DO_TOQUE_FIRME_MS : Math.ceil(efeito.ms);
        relogio.current = setTimeout(() => passo({ tipo: 'tempo', agora: performance.now() }), ms);
      } else if (efeito.tipo === 'esvaziar') pararRelogio();
      else if (efeito.tipo === 'cedo') avisos.current.aoCedo?.();
      else {
        pararRelogio();
        // O anel encheu com o dedo ainda na tela: o clique de quando ele soltar não vale. (Soltando, o
        // clique cai no próprio botão; o do teclado e o do leitor de tela não têm dedo segurando.)
        if (antes.fase === 'segurando' && evento.tipo === 'tempo') engolirCliqueFantasma(antes.dedo);
        avisos.current.aoDisparar();
      }
    }
  }, []);

  // A mesa mudou ou a sala recusou: o botão volta ao começo.
  const primeiro = useRef(true);
  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    passo({ tipo: 'reiniciar' });
  }, [reinicio, passo]);

  // Gritou e a sala não respondeu: depois de um tempo, dá para gritar de novo.
  useEffect(() => {
    if (fase !== 'disparado') return;
    const t = setTimeout(() => passo({ tipo: 'reiniciar' }), ESPERA_DO_GRITO_MS);
    return () => clearTimeout(t);
  }, [fase, passo]);

  // Desligado no meio do aperto (o parceiro respondeu): o anel esvazia.
  useEffect(() => {
    if (desligado && toque.current.fase === 'segurando') passo({ tipo: 'cancelar' });
  }, [desligado, passo]);

  useEffect(() => pararRelogio, []);

  const apertar = (ev: PointerEvent<HTMLButtonElement>) => {
    if (desligado || confirmar) return;
    // Sem foco nem seleção ao apertar; o ponteiro fica preso ao botão até soltar.
    ev.preventDefault();
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      // sem captura, o pointerup ainda chega se o dedo não sair do botão
    }
    // Não pede `isPrimary`: com outro dedo segurando a mão aberta, o deste botão não é o primário
    // da página, e o grito tem de sair igual (a máquina já ignora um 2º dedo no próprio botão).
    passo({ tipo: 'apertar', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY, agora: performance.now(), primario: ev.button === 0 });
  };
  const teclar = (ev: KeyboardEvent<HTMLButtonElement>) => {
    // Com confirmação, a tecla vira o clique de sempre (o navegador o manda).
    if (confirmar || (ev.key !== 'Enter' && ev.key !== ' ')) return;
    // O navegador transformaria a tecla num click: o grito já saiu aqui.
    ev.preventDefault();
    if (!desligado) passo({ tipo: 'tecla', tecla: ev.key, repetida: ev.repeat });
  };

  const classes = ['tc-firme', `tc-firme--${forma}`, `tc-firme--${fase}`];
  if (desligado) classes.push('tc-firme--desligado');
  if (confirmar) classes.push('tc-firme--confirmar');
  if (className) classes.push(className);
  const estilo = { '--tc-toque-firme': `${DURACAO_DO_TOQUE_FIRME_MS}ms` } as CSSProperties;
  const recorte = useId();

  return (
    <button
      type="button"
      className={classes.join(' ')}
      style={estilo}
      aria-label={rotulo}
      aria-disabled={desligado || undefined}
      onPointerDown={apertar}
      onPointerMove={(ev) => !confirmar && passo({ tipo: 'mover', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY })}
      onPointerUp={(ev) => !confirmar && passo({ tipo: 'soltar', dedo: ev.pointerId, agora: performance.now() })}
      onPointerCancel={() => !confirmar && passo({ tipo: 'cancelar' })}
      onKeyDown={teclar}
      onKeyUp={(ev) => !confirmar && ev.key === ' ' && ev.preventDefault()}
      onClick={(ev) => {
        if (desligado) return;
        if (!confirmar) passo({ tipo: 'clique', detalhe: ev.detail });
        else if (toque.current.fase !== 'disparado') confirmar(() => passo({ tipo: 'clique', detalhe: 0 }));
      }}
      onContextMenu={(ev) => ev.preventDefault()}
    >
      {forma === 'redondo' ? (
        <>
          <svg className="tc-firme-anel" viewBox="0 0 78 78" aria-hidden="true" focusable="false">
            <defs>
              <clipPath id={`${recorte}d`}>
                <rect x="39" y="0" width="39" height="78" />
              </clipPath>
              <clipPath id={`${recorte}e`}>
                <rect x="0" y="0" width="39" height="78" />
              </clipPath>
            </defs>
            <circle className="tc-firme-anel-fundo" cx="39" cy="39" r={RAIO_DO_ANEL} />
            <g clipPath={`url(#${recorte}d)`}>
              <path className="tc-firme-anel-meia tc-firme-anel-meia--1" d={MEIA_DA_DIREITA} />
            </g>
            <g clipPath={`url(#${recorte}e)`}>
              <path className="tc-firme-anel-meia tc-firme-anel-meia--2" d={MEIA_DA_ESQUERDA} />
            </g>
          </svg>
          <span className="tc-firme-disco">{fase === 'disparado' && disparado ? <span className="tc-firme-disparado">{disparado}</span> : children}</span>
        </>
      ) : (
        <>
          {children}
          <span className="tc-firme-barra" aria-hidden="true" />
        </>
      )}
    </button>
  );
}
