/**
 * Os efeitos da mesa (design 5.3 a 5.5): Web Animations, só `transform` e `opacity`, sem
 * `will-change` parado, sem React a cada quadro. O que é só enfeite e passa (o pó de tinta do
 * carimbo; na etapa 10, os arremessos) é criado e removido aqui, fora do React, como os
 * "fantasmas" do Sudoku. O estado manda; o efeito enfeita: nenhum efeito segura um toque.
 *
 * Nasce na etapa 7 com a entrada do carimbo dos gritos (140% → 100% com um tranco, o giro, o
 * tremor da mesa e o pó de tinta) e a saída dele; a 8 traz o fim da partida (a lousa descendo para
 * o meio e o confete na cor da dupla vencedora, [13]); a 10 acrescenta os arremessos e as carinhas
 * (`soltarNaCamada`: o voo em arco e o acerto, calculados em arremessos.ts); a 11, o voo da carta
 * com a batida (o tapa da manilha, a onda de ar do zap, a trombada), a vencedora em destaque, a vaza
 * recolhida, as costas de quem correu virando, dar as cartas, as costas que respiram na sua vez, o
 * giz dos tentos, o nome da plaquinha que troca e a mini-mesa que cresce ao começar. Com movimento
 * reduzido (5.5), nada escala, desliza, gira ou treme: tudo esmaece (e o fim da partida fica só com
 * o texto, sem confete).
 */
import { BALANCO_DO_CHINELO, DURACAO_DO_BALANCO_MS, type PecaAnimada, type Quadro } from './arremessos';
import { svgDoDesenho } from './arremessos/desenhos';
import { sorteioComSemente } from './cartas/tinta';

/** A curva do tranco do carimbo (`--tc-ease-tranco`). */
const TRANCO = 'cubic-bezier(0.2, 1.6, 0.4, 1)';
/** A curva de tudo o mais (`--tc-ease`). */
const SUAVE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/** A entrada do carimbo (2.7): 160 ms. */
export const ENTRADA_DO_CARIMBO_MS = 160;
/** A saída do carimbo (encolhendo para a faixa do pedido, ou só sumindo). */
export const SAIDA_DO_CARIMBO_MS = 200;
/** O tremor da mesa (`--tc-tremor`). */
export const TREMOR_MS = 220;
/** Com movimento reduzido, tudo esmaece neste tempo (5.5: 100 a 250 ms). */
export const ESMAECER_MS = 150;

/** Sem Web Animations (navegador antigo), o efeito não acontece; o estado já está certo na tela. */
function animar(el: Element | null, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  return el.animate(quadros, opcoes);
}

/**
 * O carimbo cai na tela (2.7 e 5.3): de 140% para 100% com um tranco, já com o giro dele. Com
 * movimento reduzido, aparece no tamanho final, esmaecendo.
 */
export function entrarCarimbo(el: Element | null, reduzido: boolean): Animation | null {
  if (reduzido) return animar(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ESMAECER_MS, easing: 'linear' });
  return animar(el, [{ opacity: 0, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: ENTRADA_DO_CARIMBO_MS, easing: TRANCO });
}

/**
 * O carimbo sai: o do grito encolhe para a faixa do pedido no alto da mesa (`ateAFaixa`: quanto
 * subir, em px, do meio do carimbo ao meio da faixa); sem faixa, só some. Com movimento reduzido,
 * esmaece. O elemento fica invisível no fim (`fill`), até a tela tirá-lo.
 */
export function sairCarimbo(el: Element | null, ateAFaixa: number | null, reduzido: boolean): Animation | null {
  if (reduzido || ateAFaixa === null) return sumir(el, reduzido);
  return animar(el, [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: `translateY(${(-ateAFaixa).toFixed(0)}px) scale(0.3)` }], {
    duration: SAIDA_DO_CARIMBO_MS,
    easing: SUAVE,
    fill: 'forwards',
  });
}

/**
 * A mesa treme com o grito (5.3, regra 7: só no TRUCO e nos aumentos; 6 px, 9 no DOZE!): um vaivém
 * curto que perde força. Nunca com movimento reduzido.
 */
export function tremer(el: Element | null, px: number, reduzido: boolean): Animation | null {
  if (reduzido) return null;
  const passos = [1, -0.8, 0.6, -0.4, 0.2, 0];
  const quadros: Keyframe[] = [{ transform: 'translate(0, 0)' }, ...passos.map((k, i) => ({ transform: `translate(${(k * px).toFixed(1)}px, ${((i % 2 ? 0.5 : -0.5) * k * px).toFixed(1)}px)` }))];
  return animar(el, quadros, { duration: TREMOR_MS, easing: 'linear', delay: ENTRADA_DO_CARIMBO_MS * 0.6 });
}

/** Quantas manchas o pó de tinta tem (5.3). */
export const MANCHAS_DO_PO = 6;

/**
 * O pó de tinta do carimbo (5.3): 6 manchas paradas que espirram em volta do bloco quando ele
 * bate. Criadas aqui, num elemento à parte dentro do `bloco`, e removidas pela função devolvida.
 * A `semente` faz o mesmo desenho em todos os celulares. Sem pó com movimento reduzido.
 */
export function poDeTinta(bloco: HTMLElement | null, semente: number, reduzido: boolean): () => void {
  if (!bloco || reduzido) return () => {};
  const camada = document.createElement('div');
  camada.className = 'tc-po-de-tinta';
  camada.setAttribute('aria-hidden', 'true');
  const sorteio = sorteioComSemente(semente);
  for (let i = 0; i < MANCHAS_DO_PO; i++) {
    const mancha = document.createElement('span');
    // Em volta da borda do bloco (a elipse que passa pelos cantos dele), um pouco para fora.
    const angulo = (i / MANCHAS_DO_PO) * Math.PI * 2 + 0.3 + sorteio() * 0.6;
    const longe = 0.56 + sorteio() * 0.1;
    const lado = 3 + Math.round(sorteio() * 5);
    mancha.style.left = `${(50 + Math.cos(angulo) * longe * 100).toFixed(1)}%`;
    mancha.style.top = `${(42 + Math.sin(angulo) * longe * 100).toFixed(1)}%`;
    mancha.style.width = `${lado}px`;
    mancha.style.height = `${Math.max(2, Math.round(lado * (0.6 + sorteio() * 0.5)))}px`;
    mancha.style.borderRadius = `${40 + Math.round(sorteio() * 20)}% ${45 + Math.round(sorteio() * 20)}%`;
    camada.appendChild(mancha);
    animar(mancha, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)' }], {
      duration: 120,
      delay: ENTRADA_DO_CARIMBO_MS * 0.7,
      easing: SUAVE,
      fill: 'backwards',
    });
  }
  bloco.appendChild(camada);
  return () => camada.remove();
}

/** O chip do valor pula ao mudar (5.3, Aceito: "o chip do valor cresce com um pulo"); reduzido, só esmaece. */
export function pularChip(el: Element | null, reduzido: boolean): Animation | null {
  if (reduzido) return animar(el, [{ opacity: 0.3 }, { opacity: 1 }], { duration: ESMAECER_MS, easing: 'linear' });
  return animar(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 400, easing: TRANCO });
}

/** Some esmaecendo (o véu do carimbo, o carimbo pequeno); fica invisível no fim (`fill`). */
export function sumir(el: Element | null, reduzido: boolean): Animation | null {
  return animar(el, [{ opacity: 1 }, { opacity: 0 }], { duration: reduzido ? ESMAECER_MS : SAIDA_DO_CARIMBO_MS, easing: 'linear', fill: 'forwards' });
}

/** A lousa desce do alto para o meio da tela no fim da partida (2.9, [13]); reduzido, só esmaece. */
export function descerLousa(el: Element | null, reduzido: boolean): Animation | null {
  if (reduzido) return animar(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ESMAECER_MS, easing: 'linear' });
  return animar(el, [{ opacity: 0, transform: 'translateY(-38vh) scale(0.55)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 520, easing: SUAVE });
}

/** Quantos papeizinhos o confete do fim da partida tem (a regra de sempre: até 30 partículas). */
export const PAPEIS_DO_CONFETE = 26;
/** O confete inteiro cabe nisto (S3 do fim da partida, 5.3: 2,5 s; um toque pula). */
export const CONFETE_MS = 2_500;

/**
 * O confete do fim da partida ([13], 5.3): papeizinhos na cor da dupla vencedora (`cor`; um em cada
 * três em giz) caindo do alto do `palco` e sumindo, criados e removidos aqui, fora do React. Só
 * `transform` e `opacity`, sem piscar nem laço. A `semente` faz o mesmo desenho em todos os
 * celulares. Sem confete com movimento reduzido. Devolve a função que tira tudo na hora (o toque
 * que pula).
 */
export function confete(palco: HTMLElement | null, cor: 'azul' | 'laranja', semente: number, reduzido: boolean): () => void {
  if (!palco || reduzido) return () => {};
  const camada = document.createElement('div');
  camada.className = `tc-confete tc-dupla-${cor}`;
  camada.setAttribute('aria-hidden', 'true');
  const sorteio = sorteioComSemente(semente);
  const altura = palco.clientHeight || 600;
  const animacoes: Animation[] = [];
  for (let i = 0; i < PAPEIS_DO_CONFETE; i++) {
    const papel = document.createElement('span');
    const largura = 6 + Math.round(sorteio() * 5);
    papel.style.left = `${(4 + sorteio() * 92).toFixed(1)}%`;
    papel.style.width = `${largura}px`;
    papel.style.height = `${Math.round(largura * (1.4 + sorteio() * 0.8))}px`;
    if (i % 3 === 0) papel.classList.add('tc-confete-claro');
    camada.appendChild(papel);
    const deriva = (sorteio() - 0.5) * 80;
    const giro = (sorteio() - 0.5) * 540;
    const duracao = 1_500 + sorteio() * 700;
    const atraso = sorteio() * (CONFETE_MS - duracao);
    const a = animar(
      papel,
      [
        { opacity: 0, transform: 'translate(0, -24px) rotate(0deg)' },
        { opacity: 1, transform: `translate(${(deriva * 0.2).toFixed(0)}px, ${(altura * 0.12).toFixed(0)}px) rotate(${(giro * 0.2).toFixed(0)}deg)`, offset: 0.12 },
        { opacity: 1, transform: `translate(${(deriva * 0.8).toFixed(0)}px, ${(altura * 0.75).toFixed(0)}px) rotate(${(giro * 0.8).toFixed(0)}deg)`, offset: 0.8 },
        { opacity: 0, transform: `translate(${deriva.toFixed(0)}px, ${(altura * 0.95).toFixed(0)}px) rotate(${giro.toFixed(0)}deg)` },
      ],
      { duration: duracao, delay: atraso, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)', fill: 'both' },
    );
    if (a) animacoes.push(a);
  }
  palco.appendChild(camada);
  const fim = setTimeout(() => camada.remove(), CONFETE_MS + 100);
  return () => {
    clearTimeout(fim);
    animacoes.forEach((a) => a.cancel());
    camada.remove();
  };
}

/* ------------------------------------------------------------------ Arremessos e carinhas (etapa 10) */

/** Um quadro de uma peça da zoeira, em CSS: só `transform` e `opacity`. */
function quadroNaTela(q: Quadro): Keyframe {
  return {
    offset: q.offset,
    opacity: q.opacidade,
    transform: `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%) rotate(${q.giro.toFixed(1)}deg) scale(${q.escalaX.toFixed(3)}, ${q.escalaY.toFixed(3)})`,
  };
}

/**
 * Solta na `camada` as peças de um arremesso ou de uma carinha ([16], 5.4; arremessos.ts calcula onde
 * e quando): cada peça é um elemento com o desenho, criado aqui e tirado no fim, fora do React, como
 * os "fantasmas" do Sudoku. Só `transform` e `opacity`; antes do atraso e depois do fim a peça fica
 * invisível (a opacidade de base é 0, sem `fill`), então o voo some no instante em que o acerto
 * começa. `balanco`: o avatar que balança com o chinelo (`em`: ms depois de sair). Sem Web Animations,
 * nada aparece. Devolve a função que tira tudo na hora; sozinha, tira no fim.
 */
export function soltarNaCamada(camada: HTMLElement | null, pecas: readonly PecaAnimada[], balanco: { el: Element | null; em: number } | null = null): () => void {
  if (!camada) return () => {};
  const elementos: HTMLElement[] = [];
  const animacoes: Animation[] = [];
  let fim = 0;
  for (const peca of pecas) {
    const el = document.createElement('div');
    el.className = 'tc-zoeira-peca';
    el.style.width = `${peca.tamanho.toFixed(1)}px`;
    el.style.height = `${peca.tamanho.toFixed(1)}px`;
    el.innerHTML = svgDoDesenho(peca.desenho);
    camada.appendChild(el);
    elementos.push(el);
    const a = animar(el, peca.quadros.map(quadroNaTela), { duration: peca.duracao, delay: peca.atraso, easing: 'linear' });
    if (a) animacoes.push(a);
    fim = Math.max(fim, peca.atraso + peca.duracao);
  }
  if (balanco?.el) {
    const a = animar(
      balanco.el,
      BALANCO_DO_CHINELO.map((giro) => ({ transform: `rotate(${giro}deg)` })),
      { duration: DURACAO_DO_BALANCO_MS, delay: balanco.em, easing: 'ease-out' },
    );
    if (a) animacoes.push(a);
    fim = Math.max(fim, balanco.em + DURACAO_DO_BALANCO_MS);
  }
  let tirou = false;
  const tirar = () => {
    if (tirou) return;
    tirou = true;
    clearTimeout(relogio);
    animacoes.forEach((a) => a.cancel());
    elementos.forEach((el) => el.remove());
  };
  const relogio = setTimeout(tirar, fim + 80);
  return tirar;
}

/* ------------------------------------------------------------------ Cartas, vaza, giz e a mesa (etapa 11) */

/** Um deslocamento em px, no plano do elemento que anima. */
export interface Desvio {
  dx: number;
  dy: number;
}

/** O voo da carta (5.3: 260 ms). */
export const VOO_MS = 260;
/** O tapa da manilha ao pousar (achata 6% e volta). */
const TAPA_MS = 140;
/** A onda de ar do zap. */
const ONDA_MS = 420;
/** A vaza recolhida (5.3: 450 ms). */
const RECOLHER_MS = 450;
/** Cada carta de quem correu vira em 200 ms, 60 ms depois da anterior (5.3). */
const VIRAR_MS = 200;
const ENTRE_VIRADAS_MS = 60;
/** Cada costa dada voa em 180 ms (dar as cartas, 5.3). */
const DAR_MS = 180;

/**
 * A carta jogada voa até o lugar dela na mesa (5.3): sai de `de` (o lugar de quem jogou, ou o dedo
 * que soltou a minha) com um giro de até ±6° (`giro`, o mesmo em todos os celulares) e uma curva
 * leve, um pouco maior, e pousa; ao pousar, a manilha dá o tapa (achata 6% e volta), o zap também
 * solta uma onda de ar, e a manilha em cima de outra a faz tremer (`trombada`). A coberta só pousa.
 * `el`: o embrulho da carta (`.tc-voo`), dentro do lugar dela na mesa. `duracaoMs`: o voo (padrão
 * `VOO_MS`; a carta dos outros encurta para pousar no ponto comum, roteiro.ts). `aoPousar`: no fim
 * do voo (a batida, o som). Com movimento reduzido, a carta só aparece esmaecendo (150 ms), na hora
 * do pouso. Devolve a função que tira tudo na hora.
 */
export function voarCarta(
  el: HTMLElement | null,
  de: Desvio,
  opcoes: {
    giro: number;
    esperaMs: number;
    duracaoMs?: number;
    batida: 'comum' | 'coberta' | 'tapa' | 'zap' | 'trombada';
    reduzido: boolean;
    outra?: Element | null;
    aoPousar?: () => void;
  },
): () => void {
  if (!el) return () => {};
  const animacoes: Animation[] = [];
  const soltas: HTMLElement[] = [];
  const guardar = (a: Animation | null) => {
    if (a) animacoes.push(a);
    return a;
  };
  const relogios: ReturnType<typeof setTimeout>[] = [];
  const { giro, esperaMs, duracaoMs = VOO_MS, batida, reduzido, outra, aoPousar } = opcoes;
  const pouso = esperaMs + duracaoMs;
  if (reduzido) {
    const esmaecer = Math.min(ESMAECER_MS, duracaoMs);
    guardar(animar(el, [{ opacity: 0 }, { opacity: 1 }], { duration: esmaecer, delay: pouso - esmaecer, easing: 'linear', fill: 'backwards' }));
    if (aoPousar) relogios.push(setTimeout(aoPousar, pouso));
  } else {
    // A curva: o meio do caminho sai um pouco para o lado (perpendicular ao voo).
    const distancia = Math.hypot(de.dx, de.dy) || 1;
    const curva = Math.min(24, distancia * 0.12);
    const meio = { x: de.dx * 0.45 + (-de.dy / distancia) * curva, y: de.dy * 0.45 + (de.dx / distancia) * curva };
    guardar(
      animar(
        el,
        [
          { transform: `translate(${de.dx.toFixed(1)}px, ${de.dy.toFixed(1)}px) rotate(${(giro * 2).toFixed(1)}deg) scale(1.14)` },
          { transform: `translate(${meio.x.toFixed(1)}px, ${meio.y.toFixed(1)}px) rotate(${giro.toFixed(1)}deg) scale(1.08)`, offset: 0.55 },
          { transform: 'translate(0, 0) rotate(0deg) scale(1)' },
        ],
        { duration: duracaoMs, delay: esperaMs, easing: SUAVE, fill: 'backwards' },
      ),
    );
    if (batida === 'tapa' || batida === 'zap' || batida === 'trombada') {
      guardar(
        animar(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.04, 0.94)', offset: 0.4 }, { transform: 'scale(1)' }], {
          duration: TAPA_MS,
          delay: pouso,
          easing: SUAVE,
          composite: 'add',
        }),
      );
    }
    if (batida === 'zap' && el.parentElement) {
      const onda = document.createElement('span');
      onda.className = 'tc-onda-de-ar';
      onda.setAttribute('aria-hidden', 'true');
      el.parentElement.appendChild(onda);
      soltas.push(onda);
      guardar(animar(onda, [{ opacity: 0.55, transform: 'translate(-50%, -50%) scale(0.6)' }, { opacity: 0, transform: 'translate(-50%, -50%) scale(1.8)' }], { duration: ONDA_MS, delay: pouso, easing: SUAVE, fill: 'both' }));
      relogios.push(setTimeout(() => onda.remove(), pouso + ONDA_MS + 40));
    }
    if (batida === 'trombada' && outra) {
      guardar(
        animar(outra, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], {
          duration: 160,
          delay: pouso,
          easing: 'linear',
          composite: 'add',
        }),
      );
    }
    if (aoPousar) relogios.push(setTimeout(aoPousar, pouso));
  }
  return () => {
    relogios.forEach(clearTimeout);
    animacoes.forEach((a) => a.cancel());
    soltas.forEach((s) => s.remove());
  };
}

/** A vencedora da vaza em destaque (5.2, 5.3): um pulo a mais, de onde ela já está (por cima, maior). Reduzido: nada. */
export function destacarVencedora(els: readonly Element[], reduzido: boolean): void {
  if (reduzido) return;
  for (const el of els) animar(el, [{ transform: 'scale(1)' }, { transform: 'translateY(-4px) scale(1.07)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 300, easing: TRANCO, composite: 'add' });
}

/**
 * A vaza recolhida (5.3): as cartas deslizam para o lado de quem levou (`para`, o desvio até a
 * plaquinha dele) e somem; melou (`para` null), só somem. Ficam invisíveis no fim (`fill`), até a
 * mesa tirá-las. Reduzido: só esmaecem.
 */
export function recolherVaza(els: readonly Element[], para: Desvio | null, reduzido: boolean): void {
  for (const el of els) {
    if (reduzido || para === null) {
      animar(el, [{ opacity: 1 }, { opacity: 0 }], { duration: reduzido ? ESMAECER_MS : RECOLHER_MS, delay: reduzido ? RECOLHER_MS - ESMAECER_MS : 0, easing: 'linear', fill: 'forwards' });
      continue;
    }
    animar(
      el,
      [
        { opacity: 1, transform: 'translate(0, 0) scale(1)' },
        { opacity: 1, transform: `translate(${(para.dx * 0.5).toFixed(1)}px, ${(para.dy * 0.5).toFixed(1)}px) scale(0.75)`, offset: 0.6 },
        { opacity: 0, transform: `translate(${(para.dx * 0.8).toFixed(1)}px, ${(para.dy * 0.8).toFixed(1)}px) scale(0.5)` },
      ],
      { duration: RECOLHER_MS, easing: SUAVE, fill: 'forwards' },
    );
  }
}

/** As cartas de quem correu viram (5.3: giro em Y, 200 ms cada, 60 ms entre elas). Reduzido: só piscam de leve, sem girar. */
export function virarCartas(els: readonly Element[], reduzido: boolean): void {
  els.forEach((el, i) => {
    const quadros: Keyframe[] = reduzido
      ? [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }]
      : [{ transform: 'perspective(240px) rotateY(0deg)' }, { transform: 'perspective(240px) rotateY(90deg) translateY(-4px)', offset: 0.5 }, { transform: 'perspective(240px) rotateY(180deg)' }];
    animar(el, quadros, { duration: VIRAR_MS, delay: i * ENTRE_VIRADAS_MS, easing: 'ease-in-out', composite: reduzido ? 'replace' : 'add' });
  });
}

/** O nome das animações de dar as cartas: a mão que abre no meio delas as termina na hora (Mao.tsx). */
export const ID_DE_DAR = 'tc-dar';

/**
 * Dar as cartas (5.3): cada costa sai do meio da mesa (`de`: o desvio até lá) e voa até o lugar dela,
 * uma por vez, na ordem do jogo (60 ms entre elas), a partir de `esperaMs`; até a vez dela, fica
 * escondida (as costas da mão nova já estão nos lugares quando o estado chega). O movimento soma ao
 * que a costa já tem (o leque da plaquinha); a opacidade não soma (somada, 0 + 1 seria 1 e a costa
 * ficaria à vista no meio da mesa). Reduzido: as cartas já aparecem nos lugares.
 */
export function darCartas(alvos: readonly { el: Element; de: Desvio }[], entreMs: number, reduzido: boolean, esperaMs = 0): void {
  if (reduzido) return;
  alvos.forEach(({ el, de }, i) => {
    const tempo: KeyframeAnimationOptions = { duration: DAR_MS, delay: esperaMs + i * entreMs, easing: SUAVE, fill: 'backwards' };
    const voo = animar(el, [{ transform: `translate(${de.dx.toFixed(1)}px, ${de.dy.toFixed(1)}px) scale(0.6)` }, { transform: 'translate(0, 0) scale(1)' }], { ...tempo, composite: 'add' });
    const aparecer = animar(el, [{ opacity: 0 }, { opacity: 1 }], tempo);
    if (voo) voo.id = ID_DE_DAR;
    if (aparecer) aparecer.id = ID_DE_DAR;
  });
}

/** Sua vez ([6], 5.3): as costas da mão "respiram" uma vez (300 ms). Reduzido: nada. */
export function respirarMao(el: Element | null, reduzido: boolean): void {
  if (reduzido) return;
  animar(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.04)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 300, easing: SUAVE });
}

/**
 * Os tentos a giz na lousa (2.9, 5.3): cada risco novo se desenha (`stroke-dashoffset`, os riscos
 * têm `pathLength` 1), 70 ms, um a cada 90 ms, a partir de `esperaMs`; até lá, ficam apagados.
 * Reduzido: aparecem de uma vez, esmaecendo (o som do giz continua).
 */
export function desenharGiz(riscos: readonly Element[], esperaMs: number, entreMs: number, reduzido: boolean): void {
  riscos.forEach((risco, i) => {
    if (reduzido) {
      animar(risco, [{ opacity: 0 }, { opacity: 1 }], { duration: ESMAECER_MS, delay: esperaMs, easing: 'linear', fill: 'backwards' });
      return;
    }
    animar(risco, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 70, delay: esperaMs + i * entreMs, easing: 'ease-out', fill: 'backwards' });
  });
}

/** O nome da plaquinha troca com um giro (5.3: troca de lugar, retorno). Reduzido: só esmaece. */
export function trocarNome(el: Element | null, reduzido: boolean): void {
  if (reduzido) {
    animar(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ESMAECER_MS, easing: 'linear' });
    return;
  }
  animar(el, [{ opacity: 0, transform: 'perspective(200px) rotateX(90deg)' }, { opacity: 1, transform: 'perspective(200px) rotateX(0deg)' }], { duration: 300, easing: SUAVE });
}

/** Ao começar ([2]), a mini-mesa cresce até virar a mesa de [5]. Reduzido: só esmaece. */
export function crescerMesa(el: Element | null, reduzido: boolean): void {
  if (reduzido) {
    animar(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ESMAECER_MS, easing: 'linear' });
    return;
  }
  animar(el, [{ opacity: 0, transform: 'scale(0.55)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, easing: SUAVE });
}
