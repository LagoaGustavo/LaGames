/**
 * As animações do tabuleiro (docs/jogos/sudoku-design.md, 5.3): só `transform` e `opacity`,
 * com Web Animations, para o que tem atraso por casa. Nada aqui segura o toque: as camadas
 * animadas não recebem ponteiro e mexer de novo numa casa termina na hora o que ela fazia.
 *
 * - A luz (`.sd-luz`) fica abaixo das anotações e do número: ondas, clarão, pulso reduzido.
 * - "Fantasmas": cópias das anotações ou do número que saíram, esmaecendo por cima da casa
 *   (o jogador vê o que sumiu). Ficam numa camada própria, fora do que o React desenha.
 */
import type { Acende } from './roteiro';

const CURVA = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
const ONDA = [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }];

function casa(tab: HTMLElement, i: number): HTMLElement | null {
  return tab.querySelector<HTMLElement>(`.sd-c[data-i="${i}"]`);
}

function animar(el: Element | null, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  try {
    return el.animate(quadros, opcoes);
  } catch {
    return null;
  }
}

/** Termina o que a luz da casa fazia (interrompível, regra 6). */
function luzLimpa(c: HTMLElement): HTMLElement | null {
  const luz = c.querySelector<HTMLElement>('.sd-luz');
  luz?.getAnimations?.().forEach((a) => a.cancel());
  if (luz) delete luz.dataset.cor;
  return luz;
}

/** A onda das unidades completas: cada casa acende 300 ms, com o seu atraso. */
export function onda(tab: HTMLElement, casas: readonly Acende[], reduzido: boolean): void {
  for (const { celula, atraso } of casas) {
    const c = casa(tab, celula);
    if (!c || c.dataset.fundo === 'selecionada') continue;
    animar(luzLimpa(c), ONDA, { duration: 300, delay: reduzido ? 0 : atraso, easing: 'ease-out' });
  }
}

/** O pulso dos 9 do número completo; reduzido: um clarão do fundo "igual". */
export function pulso(tab: HTMLElement, casas: readonly Acende[], reduzido: boolean): void {
  for (const { celula, atraso } of casas) {
    const c = casa(tab, celula);
    if (!c) continue;
    if (reduzido) {
      const luz = luzLimpa(c);
      if (luz) luz.dataset.cor = 'igual';
      animar(luz, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 150 });
      continue;
    }
    animar(c.querySelector('.sd-num'), [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'scale(1)' }], {
      duration: 320,
      delay: atraso,
      easing: 'ease-in-out',
    });
  }
}

/** O clarão do desfazer: luz em caneta, 280 ms. */
export function clarao(tab: HTMLElement, celula: number): void {
  const c = casa(tab, celula);
  if (!c) return;
  const luz = luzLimpa(c);
  if (!luz) return;
  luz.dataset.cor = 'caneta';
  const a = animar(luz, [{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-out' });
  if (a) a.onfinish = () => delete luz.dataset.cor;
}

/** A onda final (5.4): a folha acende a partir da casa jogada; reduzido, toda junta. */
export function ondaFinal(tab: HTMLElement, casas: readonly Acende[], reduzido: boolean): void {
  for (const { celula, atraso } of casas) {
    const c = casa(tab, celula);
    if (!c) continue;
    const luz = luzLimpa(c);
    if (reduzido) {
      animar(luz, [{ opacity: 0 }, { opacity: 1, offset: 1 / 3 }, { opacity: 0 }], { duration: 450 });
      c.style.setProperty('--tinta-em', '150ms');
    } else {
      animar(luz, ONDA, { duration: 420, delay: 120 + atraso, easing: 'ease-out' });
      // O número passa de caneta a tinta no pico da luz da casa.
      c.style.setProperty('--tinta-em', `${120 + atraso + 126}ms`);
    }
  }
}

/** Pular a celebração: as luzes apagam e a tinta já está passada. */
export function terminarFinal(tab: HTMLElement): void {
  tab.querySelectorAll<HTMLElement>('.sd-c').forEach((c) => {
    luzLimpa(c);
    c.style.setProperty('--tinta-em', '0ms');
  });
}

/* ------------------------------------------------------------------ Fantasmas */

/** `mascara`: só estas anotações saíram (as outras continuam na casa). */
export type Fantasma = { celula: number; tipo: 'notas' | 'numero'; mascara?: number };

/**
 * Copia AGORA (antes de o React redesenhar) o que vai sumir das casas, e põe as cópias na
 * camada `camada`, esmaecendo. Chame no toque, logo depois de mudar o estado.
 */
export function fantasmas(tab: HTMLElement, camada: HTMLElement, lista: readonly Fantasma[], reduzido: boolean): void {
  if (!lista.length) return;
  const base = camada.getBoundingClientRect();
  for (const { celula, tipo, mascara } of lista) {
    const c = casa(tab, celula);
    const original = c?.querySelector<HTMLElement>(tipo === 'notas' ? '.sd-notas' : '.sd-num');
    if (!c || !original) continue;
    camada.querySelectorAll(`[data-de="${celula}"]`).forEach((f) => f.remove());
    const r = c.getBoundingClientRect();
    const estilo = getComputedStyle(original);
    const caixa = document.createElement('div');
    caixa.className = 'sd-fantasma';
    caixa.dataset.de = String(celula);
    Object.assign(caixa.style, {
      left: `${r.left - base.left}px`,
      top: `${r.top - base.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
    const copia = original.cloneNode(true) as HTMLElement;
    copia.style.fontSize = estilo.fontSize;
    copia.style.fontWeight = estilo.fontWeight;
    copia.style.color = estilo.color;
    copia.style.animation = 'none';
    if (tipo === 'notas' && mascara !== undefined) {
      [...copia.children].forEach((n, k) => {
        if (mascara & (1 << k)) return;
        n.textContent = '';
        n.removeAttribute('data-acesa');
      });
    }
    caixa.appendChild(copia);
    camada.appendChild(caixa);
    const [dur, escala] = tipo === 'notas' ? [180, 0.6] : [100, 0.92];
    const quadros = reduzido ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${escala})` }];
    const a = animar(copia, quadros, { duration: dur, easing: CURVA, fill: 'forwards' });
    if (a) a.onfinish = () => caixa.remove();
    else caixa.remove();
  }
}
