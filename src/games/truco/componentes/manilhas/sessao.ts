/**
 * Tudo o que um PA liga (animações, relógios, partículas, z-index, atributos), guardado para
 * desligar de uma vez: soltar o dedo no meio do PA apaga tudo na hora, sem sobrar partícula nem
 * animação, e as cartas voltam à ordem. Serve aos dois estilos (Naipe vivo e Carta rara).
 */
import { TETO_DE_PARTICULAS } from '../../manilhas/roteiro';

export class Sessao {
  private animacoes = new Set<Animation>();
  private relogios = new Set<number>();
  private noQuadros = new Set<number>();
  private soltas = new Set<HTMLElement>();
  private alturas = new Map<HTMLElement, string>();
  private limpezas: (() => void)[] = [];

  /** Uma animação (Web Animations) que morre com a sessão. */
  animar(el: Element | null | undefined, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
    if (!el) return null;
    const animacao = el.animate(quadros, opcoes);
    this.animacoes.add(animacao);
    return animacao;
  }

  /** Larga uma animação antes do fim da sessão (o PA acabou e o laço do CSS assume). */
  largar(animacao: Animation): void {
    animacao.cancel();
    this.animacoes.delete(animacao);
  }

  /** No próximo quadro (antes de pintar), se a sessão ainda estiver de pé. */
  noQuadro(fazer: () => void): void {
    const id = requestAnimationFrame(() => {
      this.noQuadros.delete(id);
      fazer();
    });
    this.noQuadros.add(id);
  }

  depois(ms: number, fazer: () => void): void {
    const id = window.setTimeout(() => {
      this.relogios.delete(id);
      fazer();
    }, ms);
    this.relogios.add(id);
  }

  /**
   * Uma partícula solta no céu do palco: nasce, voa e some sozinha. Quem solta uma rajada cria todas
   * de uma vez (um recálculo de estilo só); cada uma espera apagada (opacity 0 no estilo; o `delay`
   * sem `fill: backwards` não mostra o 1º quadro antes da hora). Com o céu cheio
   * (`TETO_DE_PARTICULAS`, somando todos os PAs), não nasce. `easing`: a curva do voo inteiro (a de
   * cada trecho vai nos quadros). `preencher: 'both'`: o 1º quadro já vale durante o `atraso` (para
   * atrasos curtos, como as faíscas da Carta rara: a partícula nasce visível e a animação vai para o
   * compositor desde o começo). Devolve a partícula (para quem quiser pôr uma cor), ou `null`.
   */
  particula(
    ceu: HTMLElement,
    classe: string,
    x: number,
    y: number,
    w: number,
    h: number,
    quadros: Keyframe[],
    duracao: number,
    atraso = 0,
    easing = 'linear',
    preencher: 'forwards' | 'both' = 'forwards',
  ): HTMLElement | null {
    if (ceu.childElementCount >= TETO_DE_PARTICULAS) return null;
    const el = document.createElement('i');
    el.className = `tc-mn-p ${classe}`;
    el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;margin:${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px;opacity:0`;
    ceu.appendChild(el);
    this.soltas.add(el);
    const animacao = el.animate(quadros, { duration: duracao, delay: Math.max(0, atraso), fill: preencher, easing });
    animacao.onfinish = () => {
      el.remove();
      this.soltas.delete(el);
    };
    return el;
  }

  /** Põe `el` na frente das irmãs (z-index); o valor de antes volta com `baixar` ou ao cancelar. */
  elevar(el: HTMLElement, z = 10): void {
    if (!this.alturas.has(el)) this.alturas.set(el, el.style.zIndex);
    el.style.zIndex = String(z);
  }

  baixar(el: HTMLElement): void {
    const antes = this.alturas.get(el);
    if (antes === undefined) return;
    el.style.zIndex = antes;
    this.alturas.delete(el);
  }

  aoCancelar(fazer: () => void): void {
    this.limpezas.push(fazer);
  }

  cancelar(): void {
    this.relogios.forEach((id) => window.clearTimeout(id));
    this.noQuadros.forEach((id) => cancelAnimationFrame(id));
    this.animacoes.forEach((a) => a.cancel());
    this.soltas.forEach((el) => el.remove());
    this.alturas.forEach((antes, el) => {
      el.style.zIndex = antes;
    });
    this.limpezas.forEach((fazer) => fazer());
    this.relogios.clear();
    this.noQuadros.clear();
    this.animacoes.clear();
    this.soltas.clear();
    this.alturas.clear();
    this.limpezas = [];
  }
}

/**
 * Vibra, se der: só onde existe `navigator.vibrate` (Android) e só depois de um toque de verdade na
 * página (sem ele o navegador recusa e reclama no console). `0` para a vibração.
 */
export function vibrar(padrao: readonly number[] | 0): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const ativacao = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (ativacao && !ativacao.hasBeenActive) return;
  try {
    navigator.vibrate(padrao === 0 ? 0 : [...padrao]);
  } catch {
    /* sem vibração: tudo bem */
  }
}
