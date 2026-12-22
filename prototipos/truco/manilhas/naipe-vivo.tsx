/**
 * Manilhas, direção "Naipe vivo" (protótipo para o dono julgar; nada aqui entra em src/ ainda).
 * Abre pelo Vite: /prototipos/truco/manilhas/naipe-vivo.html
 *
 * Cada manilha ganha vida com o elemento do próprio naipe, e a intensidade sobe a cada degrau:
 *   pica-fumo ♦  o ouro reluz: pulinho, estrelinhas sobre os naipes, losangos de ouro saltando   0,6 s
 *   espadilha ♠  uma lâmina de luz corta a carta na diagonal, faíscas de metal, brilho de aço   0,85 s
 *   copas ♥      a carta bate como coração (tum-tum duas vezes), ondas vermelhas e calor         1,1 s
 *   zap ♣        explode: clarão, onda de choque, tremor, vizinhas arremessadas, fogo, brasas    1,4 s
 * O "PA!" toca na primeira vez que a mão abre na rodada; reabrir toca a versão curta. Depois a
 * manilha fica "viva" (laço calmo, em CSS) enquanto o dedo segura. A carta de verdade
 * (componentes/Carta.tsx) fica no meio; o efeito são camadas por baixo, por cima e em volta dela.
 * Só transform e opacity animam (Web Animations no PA e no laço do fogo do zap, CSS nos outros
 * laços). Sem som; vibração só se houver.
 */
import { StrictMode, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { FORCA_DA_MANILHA, lerCarta } from '../../../src/games/truco/cartas/pecas';
import { Carta } from '../../../src/games/truco/componentes/Carta';
import { registrarFontes } from '../../../src/games/truco/fontes';
import '../../../src/games/truco/truco.css';
import './naipe-vivo.css';

registrarFontes();

/* ================================================================== Receitas */

type Forca = 1 | 2 | 3 | 4;

interface Efeito {
  nome: string;
  simbolo: string;
  cor: string;
  /** Duração do PA completo e do curto (reabrir a mão na mesma rodada), em ms. */
  duracao: number;
  curta: number;
  vibrar: number[];
  vibrarCurto: number[];
  /** Escala que a carta segura enquanto está à frente (para afastar as vizinhas o bastante). */
  segura: number;
  /** Escala das vizinhas afastadas. */
  vizinho: number;
  /** Quanto as cartas à esquerda vão para a esquerda (fração do afastamento). */
  esquerda: number;
  /** No PA completo, vem para a frente das vizinhas (e elas abrem espaço). */
  frente: boolean;
  /** Fração do PA em que a carta volta para trás da vizinha e as vizinhas voltam ao lugar. */
  volta: number;
}

const EFEITO: Record<Forca, Efeito> = {
  1: { nome: 'Pica-fumo', simbolo: '♦', cor: '#f2bf2e', duracao: 600, curta: 300, vibrar: [18], vibrarCurto: [10], segura: 1, vizinho: 1, esquerda: 0, frente: false, volta: 1 },
  2: { nome: 'Espadilha', simbolo: '♠', cor: '#c9d0d4', duracao: 850, curta: 400, vibrar: [12, 50, 40], vibrarCurto: [22], segura: 1.1, vizinho: 0.97, esquerda: 0.3, frente: true, volta: 0.72 },
  3: { nome: 'Copas', simbolo: '♥', cor: '#e0352b', duracao: 1100, curta: 500, vibrar: [50, 120, 35, 330, 45, 110, 30], vibrarCurto: [45, 110, 30], segura: 1.12, vizinho: 0.95, esquerda: 0.38, frente: true, volta: 0.76 },
  4: { nome: 'Zap', simbolo: '♣', cor: '#ffe59a', duracao: 1400, curta: 600, vibrar: [90, 40, 60, 30, 220], vibrarCurto: [60, 40, 110], segura: 1.18, vizinho: 0.92, esquerda: 0.55, frente: true, volta: 0.74 },
};

/** Vira 4 → as manilhas são os 5. */
const POSTO_DA_MANILHA = '5';
const PASSO = 0.62; // leque sobreposto: passo de 0,62× a largura (design [7])
const CRESCE = 1.1; // a mão aberta cresce 1,1× em telas de até 360 px
const ANGULO = (Math.atan2(140, 100) * 180) / Math.PI; // a diagonal da carta: 54,46°

function forcaDe(carta: string): Forca | 0 {
  const lida = lerCarta(carta);
  return lida && lida.posto === POSTO_DA_MANILHA ? FORCA_DA_MANILHA[lida.naipe] : 0;
}

const T = (x = 0, y = 0, r = 0, s = 1) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
const sortear = (a: number, b: number) => a + Math.random() * (b - a);

function vibrar(padrao: number[] | number): void {
  try {
    // Sem toque anterior na página o navegador bloqueia a vibração e suja o console: nem chama.
    const ativou = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
    if (typeof navigator.vibrate === 'function' && ativou) navigator.vibrate(padrao);
  } catch {
    /* sem vibração: tudo bem */
  }
}

/* ================================================================== Sessão: tudo o que um PA liga, para desligar de uma vez */

class Sessao {
  private anims = new Set<Animation>();
  private timers = new Set<number>();
  private soltas = new Set<HTMLElement>();
  private limpezas: Array<() => void> = [];

  animar(el: Element | null, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
    if (!el) return null;
    const an = el.animate(quadros, opcoes);
    this.anims.add(an);
    return an;
  }

  largar(an: Animation): void {
    an.cancel();
    this.anims.delete(an);
  }

  depois(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  /**
   * Uma partícula solta no céu do palco: nasce, voa e some sozinha. Todas as de uma rajada entram no
   * DOM de uma vez (um recálculo de estilo só, em vez de um por partícula) e esperam apagadas
   * (opacity 0 no estilo; o `delay` da animação, sem `fill: backwards`, não mostra o 1º quadro antes).
   */
  particula(ceu: HTMLElement, classe: string, x: number, y: number, w: number, h: number, quadros: Keyframe[], duracao: number, atraso = 0): void {
    const el = document.createElement('i');
    el.className = `nv-p ${classe}`;
    el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;margin:${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px;opacity:0`;
    ceu.appendChild(el);
    this.soltas.add(el);
    const an = el.animate(quadros, { duration: duracao, delay: Math.max(0, atraso), fill: 'forwards' });
    an.onfinish = () => {
      el.remove();
      this.soltas.delete(el);
    };
  }

  aoCancelar(fn: () => void): void {
    this.limpezas.push(fn);
  }

  cancelar(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.anims.forEach((an) => an.cancel());
    this.soltas.forEach((el) => el.remove());
    this.limpezas.forEach((fn) => fn());
    this.timers.clear();
    this.anims.clear();
    this.soltas.clear();
    this.limpezas = [];
  }
}

/* ================================================================== O PA */

interface Palco {
  ceu: HTMLElement;
  clarao: HTMLElement | null;
  tremor: HTMLElement | null;
}

function palcoDe(vaga: HTMLElement): Palco | null {
  const raiz = vaga.closest<HTMLElement>('.nv-palco');
  const ceu = raiz?.querySelector<HTMLElement>('.nv-ceu');
  if (!raiz || !ceu) return null;
  return { ceu, clarao: raiz.querySelector<HTMLElement>('.nv-clarao'), tremor: raiz.querySelector<HTMLElement>('.nv-tremor') };
}

/** Para onde vai cada carta da mão enquanto a manilha está à frente (px de tela). */
interface Plano {
  desvios: HTMLElement[];
  dx: number[];
  indice: number;
}

/**
 * As vizinhas abrem espaço: a carta à DIREITA da manilha sai de baixo dela por inteiro (é o canto
 * esquerdo dela, com o índice, que a manilha cobriria); as da esquerda vão um pouco para o outro lado.
 * Tudo preso às bordas do palco.
 */
function planejar(forca: Forca, indice: number, centros: number[], w: number, larguraPalco: number, esc: number): number[] {
  const ef = EFEITO[forca];
  const afasta = (1 - PASSO) * w + ((ef.segura - 1) * w) / 2 + 3 * esc - ((1 - ef.vizinho) * w) / 2;
  const temDireita = indice < centros.length - 1;
  const daEstrela = temDireita ? -0.3 * afasta : 0.12 * afasta;
  const dx = centros.map((_, j) => (j === indice ? daEstrela : j > indice ? daEstrela + afasta : daEstrela - ef.esquerda * afasta));
  let esq = Infinity;
  let dir = -Infinity;
  centros.forEach((x, j) => {
    const meia = (w / 2) * (j === indice ? ef.segura : ef.vizinho);
    esq = Math.min(esq, x + dx[j] - meia);
    dir = Math.max(dir, x + dx[j] + meia);
  });
  const margem = 6;
  const correcao = esq < margem ? margem - esq : dir > larguraPalco - margem ? larguraPalco - margem - dir : 0;
  return dx.map((v) => v + correcao);
}

interface Pedido {
  vaga: HTMLElement;
  forca: Forca;
  curta: boolean;
  /** Largura da carta / 104. */
  esc: number;
  /** Escala da vaga aberta (1,1 na mão, 1 na fileira). */
  escalaVaga: number;
  plano?: Plano;
  /** Multiplica o número de partículas (0,5 quando as 4 tocam juntas). */
  fator?: number;
}

interface Ctx {
  s: Sessao;
  d: number;
  curta: boolean;
  e: number;
  fator: number;
  palco: Palco;
  W: number;
  H: number;
  /** Centro da carta no céu do palco e meia largura/altura na tela. */
  cx: number;
  cy: number;
  hw: number;
  hh: number;
  a: (el: Element | null, quadros: Keyframe[], opcoes?: KeyframeAnimationOptions) => void;
  q: (sel: string) => HTMLElement | null;
  qq: (sel: string) => HTMLElement[];
}

function tocarPA(s: Sessao, p: Pedido): void {
  const ef = EFEITO[p.forca];
  const estrela = p.vaga.querySelector<HTMLElement>('.nv-estrela');
  const palco = palcoDe(p.vaga);
  if (!estrela || !palco) return;
  const d = p.curta ? ef.curta : ef.duracao;
  const minhas: Animation[] = [];
  const W = 104 * p.esc;
  const re = estrela.getBoundingClientRect();
  const rc = palco.ceu.getBoundingClientRect();
  const c: Ctx = {
    s,
    d,
    curta: p.curta,
    e: p.esc,
    fator: p.fator ?? 1,
    palco,
    W,
    H: W * 1.4,
    cx: re.left - rc.left + re.width / 2,
    cy: re.top - rc.top + re.height / 2,
    hw: (W * p.escalaVaga) / 2,
    hh: (W * 1.4 * p.escalaVaga) / 2,
    a: (el, quadros, opcoes = {}) => {
      const an = s.animar(el, quadros, { duration: d, fill: 'both', ...opcoes });
      if (an) minhas.push(an);
    },
    q: (sel) => estrela.querySelector<HTMLElement>(sel),
    qq: (sel) => Array.from(estrela.querySelectorAll<HTMLElement>(sel)),
  };

  estrela.dataset.fase = 'pa';
  vibrar(p.curta ? ef.vibrarCurto : ef.vibrar);

  if (!p.curta && ef.frente && p.plano) {
    p.vaga.style.zIndex = '10';
    c.cx += p.plano.dx[p.plano.indice];
    afastar(c, p.forca, p.plano, p.escalaVaga);
    s.depois(d * ef.volta, () => {
      p.vaga.style.zIndex = p.vaga.dataset.z ?? '';
    });
  }

  if (p.forca === 1) paOuros(c);
  else if (p.forca === 2) paEspadas(c);
  else if (p.forca === 3) paCopas(c);
  else paPaus(c);
  if (p.forca === 4) lacoDasLinguas(s, estrela);

  s.depois(d, () => {
    estrela.dataset.fase = 'viva';
    minhas.forEach((an) => s.largar(an));
    if (p.forca === 4) lacoDasBrasas(s, estrela, p.esc);
  });
  s.aoCancelar(() => {
    delete estrela.dataset.fase;
    p.vaga.style.zIndex = p.vaga.dataset.z ?? '';
  });
}

/** As vizinhas abrem espaço, com o jeito de cada naipe: recuam (espadas), são empurradas a cada
 *  batida (copas) ou arremessadas pela explosão (paus). */
function afastar(c: Ctx, forca: Forca, plano: Plano, escalaVaga: number): void {
  const v = EFEITO[forca].volta;
  const e = c.e;
  plano.desvios.forEach((el, j) => {
    const dx = plano.dx[j] / escalaVaga;
    if (j === plano.indice) {
      const sai = forca === 4 ? 0.06 : forca === 3 ? 0.07 : 0.1;
      c.a(el, [
        { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
        { offset: sai, transform: T(dx) },
        { offset: v, transform: T(dx), easing: 'cubic-bezier(.5,0,.3,1)' },
        { offset: 1, transform: T() },
      ]);
      return;
    }
    const lado = j > plano.indice ? 1 : -1;
    let quadros: Keyframe[];
    if (forca === 2) {
      quadros = [
        { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1.15)' },
        { offset: 0.1, transform: T(dx, 2 * e, lado * 3, 0.97) },
        { offset: v, transform: T(dx, 2 * e, lado * 3, 0.97), easing: 'cubic-bezier(.5,0,.3,1)' },
        { offset: 1, transform: T() },
      ];
    } else if (forca === 3) {
      const base = T(dx, 2 * e, lado * 3, 0.95);
      const bate = (extra: number) => T(dx + lado * extra * e, 3 * e, lado * 4, 0.95);
      const sobe = 'cubic-bezier(.3,0,.5,1)';
      const desce = 'cubic-bezier(.4,0,.6,1)';
      quadros = [
        { offset: 0, transform: T(), easing: sobe },
        { offset: 0.064, transform: bate(8), easing: desce },
        { offset: 0.155, transform: base, easing: sobe },
        { offset: 0.218, transform: bate(5), easing: desce },
        { offset: 0.36, transform: base },
        { offset: 0.52, transform: base, easing: sobe },
        { offset: 0.573, transform: bate(6), easing: desce },
        { offset: 0.65, transform: base, easing: sobe },
        { offset: 0.709, transform: bate(4), easing: desce },
        { offset: v, transform: base, easing: 'cubic-bezier(.5,0,.3,1)' },
        { offset: 1, transform: T() },
      ];
    } else {
      quadros = [
        { offset: 0, transform: T(), easing: 'cubic-bezier(.1,.9,.2,1)' },
        { offset: 0.06, transform: T(dx * 1.06, 12 * e, lado * 10, 0.92), easing: 'ease-in-out' },
        { offset: 0.16, transform: T(dx, 10 * e, lado * 8, 0.92) },
        { offset: v, transform: T(dx, 10 * e, lado * 8, 0.92), easing: 'cubic-bezier(.3,0,.3,1.25)' },
        { offset: 1, transform: T() },
      ];
    }
    c.a(el, quadros);
  });
}

/* ---------------------------------------------------------------- OUROS: o ouro reluz */
function paOuros(c: Ctx): void {
  const k = c.curta ? 0.55 : 1;
  const e = c.e;
  c.a(c.q('.nv-pulo'), [
    { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.25, transform: T(0, -12 * k * e, -2.5 * k, 1 + 0.08 * k), easing: 'cubic-bezier(.5,0,.6,1)' },
    { offset: 0.55, transform: T(0, 1.5 * e, 0.8 * k, 0.985), easing: 'ease-out' },
    { offset: 0.8, transform: T(0, -1.5 * k * e, 0, 1.006) },
    { offset: 1, transform: T() },
  ]);
  c.a(c.q('.nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.7)', easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.22, opacity: 1, transform: 'scale(1.14)' },
    { offset: 1, opacity: 0.3, transform: 'scale(1)' },
  ]);
  c.a(c.q('.nv-tinge'), [{ opacity: 0 }, { offset: 0.15, opacity: 1 }, { opacity: 0.9 }]);
  c.a(c.q('.nv-luz'), [{ opacity: 1 }, { opacity: 1 }]);
  c.qq('.nv-brilho').forEach((b, i) => {
    if (c.curta && i > 0) return;
    c.a(
      b,
      [
        { offset: 0, transform: 'scale(0) rotate(0deg)', easing: 'cubic-bezier(.2,.9,.3,1)' },
        { offset: 0.4, transform: 'scale(1.35) rotate(45deg)', easing: 'ease-in' },
        { offset: 1, transform: 'scale(0) rotate(90deg)' },
      ],
      { duration: 380 * k, delay: (50 + i * 120) * k },
    );
  });
  // Losangos de ouro saltando da carta, em arco (com gravidade) e girando. Saem da beirada de cima,
  // à direita do índice: sobem logo para fora da face e não passam por cima do número e do naipe.
  const n = Math.round((c.curta ? 5 : 12) * c.fator);
  for (let i = 0; i < n; i++) {
    const x = c.cx + sortear(-0.3, 0.6) * c.hw;
    const y = c.cy - c.hh * sortear(0.8, 0.95);
    const vx = sortear(-85, 85) * e;
    const vy = -sortear(320, 450) * e;
    const g = 1150 * e;
    const dur = sortear(520, 640) * (c.curta ? 0.8 : 1);
    const giro = sortear(180, 540) * (Math.random() < 0.5 ? -1 : 1);
    const quadros: Keyframe[] = [];
    for (let f = 0; f <= 6; f++) {
      const t = (f / 6) * (dur / 1000);
      quadros.push({
        offset: f / 6,
        transform: `translate(${(vx * t).toFixed(1)}px, ${(vy * t + 0.5 * g * t * t).toFixed(1)}px) rotate(${((giro * f) / 6).toFixed(0)}deg) scale(${f === 0 ? 0.4 : 1 - f * 0.04})`,
        opacity: f === 6 ? 0 : f === 5 ? 0.8 : 1,
      });
    }
    const t = sortear(12, 17) * e;
    c.s.particula(c.palco.ceu, 'nv-p--losango', x, y, t, t * 1.2, quadros, dur, i * 16 * k);
  }
}

/* ---------------------------------------------------------------- ESPADAS: a lâmina corta */
function paEspadas(c: Ctx): void {
  const e = c.e;
  if (c.curta) {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { offset: 0.18, transform: T(0, -5 * e, -2, 1.05), easing: 'linear' },
      { offset: 0.3, transform: T(-2 * e, -5 * e, -1, 1.05) },
      { offset: 0.38, transform: T(2 * e, -5 * e, -1, 1.05) },
      { offset: 0.46, transform: T(0, -5 * e, -1, 1.05), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: T() },
    ]);
  } else {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { offset: 0.1, transform: T(0, -8 * e, -3, 1.1) },
      { offset: 0.19, transform: T(0, -8 * e, -3, 1.1), easing: 'linear' },
      { offset: 0.22, transform: T(-3 * e, -7 * e, -2, 1.1) },
      { offset: 0.25, transform: T(3 * e, -8 * e, -1.5, 1.1) },
      { offset: 0.28, transform: T(-1.5 * e, -8 * e, -1.5, 1.1) },
      { offset: 0.32, transform: T(0, -8 * e, -1.5, 1.1), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.72, transform: T(0, -3 * e, 0, 1.03), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: T() },
    ]);
  }
  c.a(c.q('.nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.85)', easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.2, opacity: 1, transform: 'scale(1.08)' },
    { offset: 1, opacity: 0.6, transform: 'scale(1)' },
  ]);
  for (const sel of ['.nv-luz', '.nv-aco-aro']) c.a(c.q(sel), [{ opacity: 0 }, { offset: 0.12, opacity: 1 }, { opacity: 1 }]);

  // A lâmina: cresce do canto de cima à direita até o de baixo à esquerda (acelerando) e afina.
  c.a(c.q('.nv-lamina'), [
    { offset: 0, opacity: 0 },
    { offset: 0.069, opacity: 0 },
    { offset: 0.07, opacity: 1 },
    { offset: 0.42, opacity: 1 },
    { offset: 0.62, opacity: 0 },
    { offset: 1, opacity: 0 },
  ]);
  c.a(c.q('.nv-lamina-fio'), [
    { offset: 0, transform: 'scaleX(0) scaleY(1)' },
    { offset: 0.07, transform: 'scaleX(0) scaleY(1)', easing: 'cubic-bezier(.55,0,.85,.45)' },
    { offset: 0.2, transform: 'scaleX(1) scaleY(1.25)', easing: 'cubic-bezier(.3,0,.3,1)' },
    { offset: 0.45, transform: 'scaleX(1) scaleY(.2)' },
    { offset: 1, transform: 'scaleX(1) scaleY(0)' },
  ]);

  // A carta se parte por um instante ao longo do corte e volta a se juntar.
  if (!c.curta) {
    const D = Math.hypot(c.W, c.H);
    const abre = 3.5 * e;
    const escorrega = 3 * e;
    const ax = (-c.H * abre + c.W * escorrega) / D;
    const ay = (-c.W * abre - c.H * escorrega) / D;
    const troca = (antes: number, depois: number) => [
      { offset: 0, opacity: antes },
      { offset: 0.199, opacity: antes },
      { offset: 0.2, opacity: depois },
      { offset: 0.47, opacity: depois },
      { offset: 0.471, opacity: antes },
      { offset: 1, opacity: antes },
    ];
    c.a(c.q('.nv-virar'), troca(1, 0));
    c.a(c.q('.nv-metades'), troca(0, 1));
    const separa = (x: number, y: number): Keyframe[] => [
      { offset: 0, transform: T() },
      { offset: 0.2, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { offset: 0.26, transform: T(x, y) },
      { offset: 0.33, transform: T(x, y), easing: 'cubic-bezier(.6,0,.4,1)' },
      { offset: 0.47, transform: T() },
      { offset: 1, transform: T() },
    ];
    c.a(c.q('.nv-metade--a'), separa(ax, ay));
    c.a(c.q('.nv-metade--b'), separa(-ax, -ay));
  }

  // O brilho de aço percorre a face e a borda, depois a ponta da lâmina reluz.
  const ida = `rotate(${-ANGULO}deg) translateY(${(-120 * e).toFixed(1)}px)`;
  const vinda = `rotate(${-ANGULO}deg) translateY(${(120 * e).toFixed(1)}px)`;
  for (const sel of ['.nv-aco-faixa', '.nv-aco-aro-faixa']) {
    c.a(c.q(sel), [
      { offset: 0, transform: ida },
      { offset: 0.36, transform: ida, easing: 'cubic-bezier(.45,0,.35,1)' },
      { offset: 0.82, transform: vinda },
      { offset: 1, transform: vinda },
    ]);
  }
  c.a(c.q('.nv-glint'), [{ opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.nv-glint-estrela'), [
    { offset: 0, transform: 'scale(0) rotate(0deg)' },
    { offset: 0.58, transform: 'scale(0) rotate(0deg)', easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.7, transform: 'scale(1.25) rotate(35deg)', easing: 'ease-in' },
    { offset: 0.88, transform: 'scale(0) rotate(70deg)' },
    { offset: 1, transform: 'scale(0) rotate(70deg)' },
  ]);

  // Faíscas de metal: na entrada (canto de cima à direita) e na saída (canto de baixo à esquerda).
  const sobeCarta = (c.curta ? 5 : 8) * e * 1.1;
  const escala = c.curta ? 1.05 : 1.1;
  const rumo = Math.atan2(-c.H, c.W); // de baixo-esquerda para cima-direita
  const pontas = [
    { x: c.cx + c.hw * escala, y: c.cy - sobeCarta - c.hh * escala, ang: rumo, n: c.curta ? 2 : 5, quando: 0.07 },
    { x: c.cx - c.hw * escala, y: c.cy - sobeCarta + c.hh * escala, ang: rumo + Math.PI, n: c.curta ? 2 : 7, quando: 0.2 },
  ];
  for (const ponta of pontas) {
    const n = Math.max(1, Math.round(ponta.n * c.fator));
    for (let i = 0; i < n; i++) {
      const ang = ponta.ang + sortear(-0.9, 0.9);
      const dist = sortear(40, 90) * e;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist;
      const graus = (ang * 180) / Math.PI;
      c.s.particula(
        c.palco.ceu,
        'nv-p--risco',
        ponta.x,
        ponta.y,
        14 * e,
        2.5 * e,
        [
          { offset: 0, transform: `translate(0px, 0px) rotate(${graus}deg) scaleX(.3)`, opacity: 1, easing: 'cubic-bezier(.15,.8,.3,1)' },
          { offset: 0.3, transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) rotate(${graus}deg) scaleX(1)`, opacity: 1 },
          { offset: 1, transform: `translate(${dx}px, ${dy + 14 * e}px) rotate(${graus}deg) scaleX(.1)`, opacity: 0 },
        ],
        sortear(240, 380),
        ponta.quando * c.d,
      );
    }
  }
}

/* ---------------------------------------------------------------- COPAS: tum-tum */
function paCopas(c: Ctx): void {
  const e = c.e;
  const sobe = 'cubic-bezier(.3,0,.5,1)';
  const desce = 'cubic-bezier(.4,0,.6,1)';
  if (c.curta) {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: sobe },
      { offset: 0.14, transform: T(0, -6 * e, 0, 1.08), easing: desce },
      { offset: 0.34, transform: T(0, -6 * e, 0, 1.03), easing: sobe },
      { offset: 0.48, transform: T(0, -6 * e, 0, 1.06), easing: desce },
      { offset: 0.75, transform: T(0, -1 * e, 0, 1) },
      { offset: 1, transform: T() },
    ]);
  } else {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: sobe },
      { offset: 0.064, transform: T(0, -10 * e, 0, 1.17), easing: desce }, // TUM
      { offset: 0.155, transform: T(0, -10 * e, 0, 1.07), easing: sobe },
      { offset: 0.218, transform: T(0, -10 * e, 0, 1.14), easing: desce }, // tum
      { offset: 0.36, transform: T(0, -9 * e, 0, 1.04) },
      { offset: 0.52, transform: T(0, -9 * e, 0, 1.04), easing: sobe },
      { offset: 0.573, transform: T(0, -9 * e, 0, 1.12), easing: desce }, // TUM
      { offset: 0.65, transform: T(0, -9 * e, 0, 1.05), easing: sobe },
      { offset: 0.709, transform: T(0, -9 * e, 0, 1.09), easing: desce }, // tum
      { offset: 0.85, transform: T(0, -2 * e, 0, 1.01) },
      { offset: 1, transform: T() },
    ]);
  }
  // A luz sobe UMA vez por par de batidas (nada pisca acima de 2 Hz); a escala é que bate duas.
  c.a(
    c.q('.nv-aura'),
    c.curta
      ? [
          { offset: 0, opacity: 0, transform: 'scale(.9)' },
          { offset: 0.14, opacity: 1, transform: 'scale(1.08)' },
          { offset: 1, opacity: 0.65, transform: 'scale(1)' },
        ]
      : [
          { offset: 0, opacity: 0, transform: 'scale(.9)' },
          { offset: 0.07, opacity: 1, transform: 'scale(1.1)' },
          { offset: 0.3, opacity: 0.95, transform: 'scale(1.06)' },
          { offset: 0.5, opacity: 0.7, transform: 'scale(1)' },
          { offset: 0.58, opacity: 1, transform: 'scale(1.08)' },
          { offset: 0.8, opacity: 0.75, transform: 'scale(1.02)' },
          { offset: 1, opacity: 0.65, transform: 'scale(1)' },
        ],
  );
  c.a(c.q('.nv-tinge'), [{ opacity: 0 }, { offset: 0.07, opacity: 1 }, { opacity: 1 }]);
  c.a(
    c.q('.nv-calor'),
    c.curta
      ? [{ opacity: 0 }, { offset: 0.14, opacity: 1 }, { opacity: 0.35 }]
      : [{ opacity: 0 }, { offset: 0.07, opacity: 1 }, { offset: 0.32, opacity: 0.9 }, { offset: 0.5, opacity: 0.35 }, { offset: 0.58, opacity: 0.85 }, { offset: 0.82, opacity: 0.4 }, { opacity: 0.35 }],
  );
  c.a(c.q('.nv-ondas'), [{ opacity: 1 }, { opacity: 1 }]);
  // Uma onda vermelha por batida, saindo de trás da carta.
  const ondas = c.curta
    ? [
        { em: 0.1, ate: 1.4, dur: 450 },
        { em: 0.4, ate: 1.25, dur: 420 },
      ]
    : [
        { em: 0.05, ate: 1.62, dur: 650 },
        { em: 0.2, ate: 1.38, dur: 600 },
        { em: 0.56, ate: 1.5, dur: 620 },
        { em: 0.7, ate: 1.3, dur: 560 },
      ];
  c.qq('.nv-onda').forEach((el, i) => {
    const o = ondas[i];
    if (!o) return;
    c.a(
      el,
      [
        { offset: 0, transform: 'scale(1)', opacity: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { offset: 0.08, transform: `scale(${1 + (o.ate - 1) * 0.12})`, opacity: 1, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { offset: 0.55, transform: `scale(${1 + (o.ate - 1) * 0.8})`, opacity: 0.85, easing: 'cubic-bezier(.3,.6,.5,1)' },
        { offset: 1, transform: `scale(${o.ate})`, opacity: 0 },
      ],
      { duration: o.dur, delay: o.em * c.d },
    );
  });
  // Corações pequenos espirrados para fora a cada TUM. Nenhum nasce no canto de cima à esquerda (o
  // índice): saem de cima, da direita ou do meio da beirada esquerda, sempre para fora.
  const rajadas = c.curta ? [{ em: 0.12, n: 4 }] : [{ em: 0.05, n: 7 }, { em: 0.56, n: 5 }];
  for (const r of rajadas) {
    const n = Math.max(1, Math.round(r.n * c.fator));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() < 0.8 ? -Math.PI / 2 + sortear(-0.25, 1.9) : -Math.PI + sortear(-0.35, 0.1);
      const ox = c.cx + Math.cos(ang) * c.hw * 0.85;
      const oy = c.cy - 10 * e + Math.sin(ang) * c.hh * 0.85;
      const dist = sortear(50, 90) * e;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist;
      const r0 = sortear(-25, 25);
      const t = sortear(18, 25) * e;
      c.s.particula(
        c.palco.ceu,
        'nv-p--coracao',
        ox,
        oy,
        t,
        t * 0.92,
        [
          { offset: 0, transform: `translate(0px, 0px) scale(.4) rotate(${r0}deg)`, opacity: 1, easing: 'cubic-bezier(.15,.85,.35,1)' },
          { offset: 0.35, transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(1.1) rotate(${r0 * 0.4}deg)`, opacity: 1 },
          { offset: 1, transform: `translate(${dx}px, ${dy - 10 * e}px) scale(.7) rotate(0deg)`, opacity: 0 },
        ],
        sortear(520, 680),
        r.em * c.d + i * 12,
      );
    }
  }
}

/* ---------------------------------------------------------------- PAUS: o zap explode */
function paPaus(c: Ctx): void {
  const e = c.e;
  if (c.curta) {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: 'cubic-bezier(.2,1.2,.4,1)' },
      { offset: 0.1, transform: T(0, -8 * e, -1.5, 1.13), easing: 'linear' },
      { offset: 0.17, transform: T(3 * e, -8 * e, 1.5, 1.11) },
      { offset: 0.24, transform: T(-3 * e, -8 * e, -1, 1.1) },
      { offset: 0.31, transform: T(1.5 * e, -8 * e, 0.5, 1.1), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.4, transform: T(0, -7 * e, 0, 1.08), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.75, transform: T(0, -2 * e, 0, 1.01) },
      { offset: 1, transform: T() },
    ]);
  } else {
    c.a(c.q('.nv-pulo'), [
      { offset: 0, transform: T(), easing: 'cubic-bezier(.2,1.2,.4,1)' },
      { offset: 0.05, transform: T(0, -14 * e, -2, 1.26), easing: 'linear' },
      { offset: 0.085, transform: T(4 * e, -14 * e, 2.5, 1.2) },
      { offset: 0.12, transform: T(-4 * e, -15 * e, -2, 1.21) },
      { offset: 0.155, transform: T(3 * e, -13 * e, 1.5, 1.19) },
      { offset: 0.19, transform: T(-2.5 * e, -14 * e, -1.2, 1.19) },
      { offset: 0.225, transform: T(1.5 * e, -14 * e, 0.6, 1.18) },
      { offset: 0.26, transform: T(-0.8 * e, -14 * e, -0.3, 1.18), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.3, transform: T(0, -14 * e, 0, 1.17), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.6, transform: T(0, -11 * e, 0, 1.1), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 0.74, transform: T(0, -5 * e, 0, 1.03), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: T() },
    ]);
  }
  c.a(c.q('.nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.6)', easing: 'cubic-bezier(.1,.9,.3,1)' },
    { offset: c.curta ? 0.1 : 0.06, opacity: 1, transform: `scale(${c.curta ? 1.12 : 1.25})` },
    { offset: 0.35, opacity: 0.95, transform: 'scale(1.08)' },
    { offset: 1, opacity: 0.75, transform: 'scale(1)' },
  ]);
  c.a(
    c.q('.nv-choque'),
    [
      { offset: 0, transform: 'scale(.35)', opacity: 0, easing: 'cubic-bezier(.1,.7,.3,1)' },
      { offset: 0.03, transform: 'scale(.45)', opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
      { offset: 1, transform: `scale(${c.curta ? 2 : 2.8})`, opacity: 0 },
    ],
    { duration: c.curta ? 320 : 500 },
  );
  c.a(
    c.q('.nv-fogo'),
    c.curta
      ? [
          { offset: 0, opacity: 0, transform: 'scale(.6)', easing: 'cubic-bezier(.2,.8,.3,1)' },
          { offset: 0.12, opacity: 1, transform: 'scale(1.3)', easing: 'cubic-bezier(.4,0,.2,1)' },
          { offset: 1, opacity: 1, transform: 'scale(1)' },
        ]
      : [
          { offset: 0, opacity: 0, transform: 'scale(.3)', easing: 'cubic-bezier(.2,.8,.3,1)' },
          { offset: 0.04, opacity: 1, transform: 'scale(.9)', easing: 'cubic-bezier(.2,.8,.3,1)' },
          { offset: 0.12, opacity: 1, transform: 'scale(1.45)', easing: 'cubic-bezier(.4,0,.2,1)' },
          { offset: 0.3, opacity: 1, transform: 'scale(1.2)', easing: 'cubic-bezier(.4,0,.2,1)' },
          { offset: 0.6, opacity: 1, transform: 'scale(1.06)' },
          { offset: 1, opacity: 1, transform: 'scale(1)' },
        ],
  );
  c.a(c.q('.nv-tinge'), [{ opacity: 0 }, { offset: 0.05, opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.nv-calor'), [{ opacity: 0 }, { offset: 0.06, opacity: 1 }, { opacity: 0.7 }]);
  c.a(c.q('.nv-luz'), [{ opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.nv-incandescente'), [{ offset: 0, opacity: 0 }, { offset: 0.04, opacity: 1 }, { offset: 0.32, opacity: 0 }, { offset: 1, opacity: 0 }]);
  c.a(c.q('.nv-brasas'), [{ opacity: 0 }, { offset: 0.5, opacity: 0 }, { opacity: 1 }]);

  // O clarão acende a mesa (uma vez só) e a tela treme.
  const { clarao, tremor } = c.palco;
  if (clarao) {
    clarao.style.left = `${c.cx}px`;
    clarao.style.top = `${c.cy - 14 * e}px`;
    c.a(
      clarao,
      [
        { offset: 0, opacity: 0, transform: 'scale(.45)', easing: 'cubic-bezier(.2,.7,.3,1)' },
        { offset: 0.1, opacity: c.curta ? 0.5 : 1, transform: 'scale(.95)', easing: 'cubic-bezier(.3,0,.4,1)' },
        { offset: 1, opacity: 0, transform: 'scale(1.2)' },
      ],
      { duration: c.curta ? 320 : 560 },
    );
  }
  if (tremor) {
    const m = (c.curta ? 2 : 4) * e;
    const passos = c.curta ? [[0, 0], [-m, m * 0.5], [m, -m * 0.5], [0, 0]] : [[0, 0], [-m, m * 0.5], [m, -m * 0.5], [-m * 0.75, -m * 0.25], [m * 0.75, m * 0.25], [-m * 0.5, m * 0.25], [m * 0.25, -m * 0.25], [0, 0]];
    c.a(
      tremor,
      passos.map(([x, y], i) => ({ offset: i / (passos.length - 1), transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` })),
      { duration: c.curta ? 160 : 340, delay: 50 },
    );
  }

  // Brasas voando para fora, com a subida do ar quente.
  const n = Math.round((c.curta ? 10 : 24) * c.fator);
  const cores = ['nv-p--brasa', 'nv-p--brasa', 'nv-p--branca', 'nv-p--rubra'];
  for (let i = 0; i < n; i++) {
    const ang = sortear(0, Math.PI * 2);
    const ox = c.cx + Math.cos(ang) * c.hw * 0.9;
    const oy = c.cy - 14 * e + Math.sin(ang) * c.hh * 0.9;
    const dist = sortear(50, 140) * e * (c.curta ? 0.7 : 1);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - sortear(20, 60) * e;
    const t = sortear(4, 8.5) * e;
    c.s.particula(
      c.palco.ceu,
      cores[i % cores.length],
      ox,
      oy,
      t,
      t,
      [
        { offset: 0, transform: 'translate(0px, 0px) scale(1)', opacity: 1, easing: 'cubic-bezier(.1,.75,.3,1)' },
        { offset: 0.3, transform: `translate(${(dx * 0.75).toFixed(1)}px, ${(dy * 0.75).toFixed(1)}px) scale(.9)`, opacity: 1 },
        { offset: 0.55, transform: `translate(${(dx * 0.9).toFixed(1)}px, ${(dy * 0.9 - 10 * e).toFixed(1)}px) scale(.7)`, opacity: 1 },
        { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${(dy - 25 * e).toFixed(1)}px) scale(.25)`, opacity: 0 },
      ],
      sortear(650, 1100) * (c.curta ? 0.7 : 1),
      30 + i * 4,
    );
  }
}

/*
 * O laço do zap (15 línguas e 9 brasas) roda em Web Animations, não em CSS. Medido no Chrome: com 24
 * laços CSS de durações e atrasos diferentes, cada virada de volta pedia um recálculo de estilo no
 * thread principal (~95 por segundo, ~11% do thread numa máquina rápida); em WAAPI, que não dispara
 * eventos de volta, ficam inteiros no compositor (zero recálculos). Vivem na sessão: soltar o dedo
 * cancela tudo. No movimento reduzido não são criados (o fogo e as brasas ficam parados pelo CSS).
 */
function lacoDasLinguas(s: Sessao, estrela: HTMLElement): void {
  estrela.querySelectorAll<HTMLElement>('.nv-lingua').forEach((el, i) => {
    const l = LINGUAS[i];
    if (!l) return;
    const r = `rotate(${l.r}deg)`;
    s.animar(
      el,
      [
        { offset: 0, transform: `${r} scale(0.92, 0.8) skewX(-4deg)`, easing: 'ease-in-out' },
        { offset: 0.45, transform: `${r} scale(1.04, 1.12) skewX(3deg)`, easing: 'ease-in-out' },
        { offset: 1, transform: `${r} scale(0.96, 0.9) skewX(-1deg)` },
      ],
      { duration: l.d * 1000, delay: l.atraso * 1000, iterations: Infinity, direction: 'alternate' },
    );
  });
}

function lacoDasBrasas(s: Sessao, estrela: HTMLElement, e: number): void {
  estrela.querySelectorAll<HTMLElement>('.nv-brasa').forEach((el, i) => {
    const b = BRASAS[i];
    if (!b) return;
    s.animar(
      el,
      [
        { offset: 0, transform: 'translate(0px, 0px) scale(1)', opacity: 0 },
        { offset: 0.12, opacity: 1 },
        { offset: 0.5, transform: `translate(${(b.dx * e).toFixed(1)}px, ${(-b.sobe * 0.5 * e).toFixed(1)}px) scale(0.8)` },
        { offset: 1, transform: `translate(${(-b.dx * 0.4 * e).toFixed(1)}px, ${(-b.sobe * e).toFixed(1)}px) scale(0.3)`, opacity: 0 },
      ],
      { duration: b.d * 1000, delay: b.atraso * 1000, iterations: Infinity },
    );
  });
}

/* ================================================================== A carta com as camadas */

/** Línguas de fogo pela borda do zap (posição em % da carta, altura em px numa carta de 104). */
const LINGUAS = [
  ...[
    [7, 40, -16],
    [20, 56, -7],
    [35, 48, -3],
    [50, 66, 0],
    [65, 50, 3],
    [80, 58, 7],
    [93, 38, 16],
  ].map(([x, h, r]) => ({ x, y: 5, h, r })),
  // Nos lados, lambendo para cima e um pouco para fora (a base fica escondida atrás da carta).
  ...[
    [18, 36, -34],
    [40, 32, -40],
    [62, 27, -46],
    [84, 21, -54],
  ].flatMap(([y, h, r]) => [
    { x: 4, y, h, r },
    { x: 96, y, h, r: -r },
  ]),
].map((l, i) => ({ ...l, d: 0.5 + ((i * 37) % 40) / 100, atraso: -((i * 53) % 90) / 100 }));

/** Brasas que sobem em laço do zap (≤ 9). */
const BRASAS = [12, 26, 38, 50, 61, 73, 85, 31, 67].map((x, i) => {
  const d = [1.5, 1.9, 1.7, 2.1, 1.6, 1.8, 1.45, 2.2, 1.75][i];
  return {
    x,
    d,
    dx: [-10, 8, -6, 12, -8, 10, -12, 6, -4][i],
    sobe: [90, 120, 100, 130, 95, 115, 85, 140, 110][i],
    t: [5, 4, 6, 5, 4, 6, 5, 4, 5][i],
    atraso: -d * ((i * 0.37) % 1),
    rubra: i % 3 === 1,
  };
});

interface PropsVaga {
  carta: string;
  W: number;
  aberta: boolean;
  fechou: boolean;
  estilo: CSSProperties;
  z?: number;
  refVaga: (el: HTMLDivElement | null) => void;
  aoTocar?: () => void;
}

function Vaga({ carta, W, aberta, fechou, estilo, z, refVaga, aoTocar }: PropsVaga) {
  const forca = forcaDe(carta);
  const classes = ['nv-vaga'];
  if (aberta) classes.push('aberta');
  else if (fechou) classes.push('fechou');
  const tecla = aoTocar
    ? (ev: KeyboardEvent<HTMLDivElement>) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          aoTocar();
        }
      }
    : undefined;
  return (
    <div
      className={classes.join(' ')}
      style={{ ...estilo, zIndex: z }}
      data-z={z}
      ref={refVaga}
      onClick={aoTocar}
      onKeyDown={tecla}
      role={aoTocar ? 'button' : undefined}
      tabIndex={aoTocar ? 0 : undefined}
      aria-label={aoTocar ? `Repetir o PA: ${forca ? EFEITO[forca].nome : carta}` : undefined}
    >
      <div className="nv-desvio">
        <div className={`nv-estrela${forca ? ` nv-f${forca}` : ''}`}>
          <div className="nv-pulo">
            {forca > 0 && <span className="nv-fx nv-aura" />}
            {forca === 3 && (
              <span className="nv-fx nv-ondas">
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={`nv-onda nv-onda--${i}`} />
                ))}
              </span>
            )}
            {forca === 4 && <span className="nv-fx nv-choque" />}
            {forca === 4 && (
              <span className="nv-fx nv-fogo">
                {LINGUAS.map((l, i) => (
                  <i key={i} className="nv-lingua" style={{ '--x': l.x, '--y': l.y, '--h': l.h, '--r': `${l.r}deg`, '--d': `${l.d}s`, '--atraso': `${l.atraso}s` } as CSSProperties} />
                ))}
              </span>
            )}
            <span className="nv-virar">
              <span className="nv-lado nv-lado--verso">
                <Carta carta="virada" onde="mao" largura={W} rotulo={aberta ? null : undefined} />
              </span>
              <span className="nv-lado nv-lado--face" aria-hidden={!aberta}>
                <Carta carta={carta} onde="mao" manilha={forca > 0} largura={W} rotulo={aberta ? undefined : null} />
              </span>
            </span>
            {forca === 2 && (
              <span className="nv-fx nv-metades" aria-hidden="true">
                <span className="nv-metade nv-metade--a">
                  <Carta carta={carta} onde="mao" manilha largura={W} rotulo={null} />
                </span>
                <span className="nv-metade nv-metade--b">
                  <Carta carta={carta} onde="mao" manilha largura={W} rotulo={null} />
                </span>
              </span>
            )}
            {forca > 0 && forca !== 2 && (
              <span className="nv-fx nv-tinge">
                <i className="nv-aro" />
                {forca >= 3 && <i className="nv-calor" />}
              </span>
            )}
            {forca > 0 && (
              <span className="nv-fx nv-luz">
                {forca === 1 && ['a', 'b', 'c'].map((x) => <i key={x} className={`nv-brilho nv-brilho--${x}`} />)}
                {forca === 2 && (
                  <>
                    <i className="nv-aco-borda" />
                    <i className="nv-aco-faixa" />
                  </>
                )}
                {forca === 4 && <i className="nv-incandescente" />}
              </span>
            )}
            {forca === 2 && (
              <>
                <span className="nv-fx nv-aco-aro">
                  <i className="nv-aco-aro-faixa" />
                </span>
                <span className="nv-fx nv-lamina">
                  <i className="nv-lamina-fio" />
                </span>
                <span className="nv-fx nv-glint">
                  <i className="nv-glint-estrela" />
                </span>
              </>
            )}
            {forca === 4 && (
              <span className="nv-fx nv-brasas">
                {BRASAS.map((b, i) => (
                  <i
                    key={i}
                    className={`nv-brasa${b.rubra ? ' nv-brasa--rubra' : ''}`}
                    style={{ '--x': b.x, '--dx': b.dx, '--sobe': b.sobe, '--t': b.t, '--d': `${b.d}s`, '--atraso': `${b.atraso.toFixed(2)}s` } as CSSProperties}
                  />
                ))}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== A mão no celular */

interface MaoPronta {
  id: string;
  rotulo: string;
  cartas: string[];
}

const MAOS: MaoPronta[] = [
  { id: 'pica', rotulo: 'Pica-fumo', cartas: ['7p', '5o', 'Qc'] },
  { id: 'espadilha', rotulo: 'Espadilha', cartas: ['5e', 'Ko', '6c'] },
  { id: 'copas', rotulo: 'Copas', cartas: ['Jp', '3o', '5c'] },
  { id: 'zap', rotulo: 'Zap', cartas: ['6o', '5p', 'Ae'] },
  { id: 'nada', rotulo: 'Sem manilha', cartas: ['Kp', '7c', '2o'] },
  { id: 'copas-zap', rotulo: 'Copas + Zap', cartas: ['5c', 'Jo', '5p'] },
];

interface PropsMao {
  cartas: string[];
  W: number;
  larguraPalco: number;
  topo: number;
  reduzido: boolean;
  aoAbrir: () => void;
}

function Mao({ cartas, W, larguraPalco, topo, reduzido, aoAbrir }: PropsMao) {
  const [aberta, setAberta] = useState(false);
  const [fechou, setFechou] = useState(false);
  const abertaRef = useRef(false);
  const jaAbriu = useRef(false);
  const sessao = useRef<Sessao | null>(null);
  const vagas = useRef<(HTMLDivElement | null)[]>([]);
  const w = W * CRESCE;
  const passo = PASSO * w;
  const x0 = (larguraPalco - (w + 2 * passo)) / 2;
  const centros = cartas.map((_, j) => x0 + w / 2 + j * passo);
  const esc = W / 104;

  useEffect(() => {
    const s = new Sessao();
    sessao.current = s;
    return () => s.cancelar();
  }, []);

  const abrir = () => {
    const s = sessao.current;
    if (abertaRef.current || !s) return;
    abertaRef.current = true;
    setAberta(true);
    setFechou(true);
    const curta = jaAbriu.current;
    jaAbriu.current = true;
    aoAbrir();
    const estrelas = cartas
      .map((carta, i) => ({ i, forca: forcaDe(carta) }))
      .filter((x): x is { i: number; forca: Forca } => x.forca > 0)
      .sort((a, b) => a.forca - b.forca);
    if (reduzido) {
      for (const { i } of estrelas) {
        const el = vagas.current[i]?.querySelector<HTMLElement>('.nv-estrela');
        if (!el) continue;
        el.dataset.fase = 'viva';
        s.aoCancelar(() => delete el.dataset.fase);
      }
      const forte = estrelas[estrelas.length - 1];
      if (forte) vibrar(curta ? EFEITO[forte.forca].vibrarCurto : EFEITO[forte.forca].vibrar);
      return;
    }
    // A primeira manilha já vem para a frente enquanto as cartas ainda estão de costas (versos são
    // iguais: trocar a ordem agora não aparece).
    const primeira = estrelas[0];
    if (primeira && !curta && EFEITO[primeira.forca].frente) {
      const v = vagas.current[primeira.i];
      if (v) v.style.zIndex = '10';
    }
    // Mais de uma manilha: uma depois da outra, da mais fraca para a mais forte.
    let t = 90;
    for (const { i, forca } of estrelas) {
      s.depois(t, () => {
        const vaga = vagas.current[i];
        if (!vaga) return;
        const desvios = vagas.current.map((v) => v?.querySelector<HTMLElement>('.nv-desvio') ?? null);
        const plano = desvios.every((el): el is HTMLElement => el !== null)
          ? { desvios: desvios as HTMLElement[], dx: planejar(forca, i, centros, w, larguraPalco, esc), indice: i }
          : undefined;
        tocarPA(s, { vaga, forca, curta, esc, escalaVaga: CRESCE, plano });
      });
      t += (curta ? EFEITO[forca].curta : EFEITO[forca].duracao) + 80;
    }
  };

  const fechar = () => {
    if (!abertaRef.current) return;
    abertaRef.current = false;
    setAberta(false);
    sessao.current?.cancelar();
    for (const v of vagas.current) if (v) v.style.zIndex = v.dataset.z ?? '';
    vibrar(0);
  };

  const aoApertar = (ev: PointerEvent<HTMLDivElement>) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.preventDefault();
    abrir();
  };
  const teclaDesce = (ev: KeyboardEvent<HTMLDivElement>) => {
    if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) {
      ev.preventDefault();
      abrir();
    }
  };
  const teclaSobe = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === ' ' || ev.key === 'Enter') fechar();
  };

  return (
    <div className={`nv-mao${aberta ? ' aberta' : ''}`}>
      {cartas.map((carta, j) => (
        <Vaga
          key={j}
          carta={carta}
          W={W}
          aberta={aberta}
          fechou={fechou}
          z={j + 1}
          refVaga={(el) => {
            vagas.current[j] = el;
          }}
          estilo={
            {
              left: centros[j] - W / 2,
              top: topo,
              '--nv-w': `${W}px`,
              '--nv-e': esc,
              '--nv-giro': `${(j - 1) * 5}deg`,
              '--nv-ergue': `${-18 + Math.abs(j - 1) * 6}px`,
              '--nv-cresce': CRESCE,
            } as CSSProperties
          }
        />
      ))}
      <div
        className="nv-toque"
        role="button"
        tabIndex={0}
        aria-label="Segure para ver suas cartas"
        onPointerDown={aoApertar}
        onPointerUp={fechar}
        onPointerLeave={fechar}
        onPointerCancel={fechar}
        onContextMenu={(ev) => ev.preventDefault()}
        onKeyDown={teclaDesce}
        onKeyUp={teclaSobe}
        onBlur={fechar}
      />
      <div className="nv-dica" aria-hidden="true">
        Segure para ver
      </div>
    </div>
  );
}

interface PropsCelular {
  mao: MaoPronta;
  rodada: number;
  tamanho: 360 | 320;
  madeira: boolean;
  reduzido: boolean;
}

function Celular({ mao, rodada, tamanho, madeira, reduzido }: PropsCelular) {
  const grande = tamanho === 360;
  const W = grande ? 104 : 84; // --tc-carta-mao: 104 px em 360, 84 px em 320
  const chave = `${mao.id}-${rodada}-${tamanho}-${reduzido ? 'r' : 'm'}`;
  const [abertaEm, setAbertaEm] = useState<string | null>(null);
  const proximaCurta = abertaEm === chave;
  return (
    <div className="nv-coluna-celular">
      <div
        className={`tc nv-palco nv-celular tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}`}
        style={{ '--nv-pw': `${tamanho}px`, '--nv-ph': `${grande ? 780 : 600}px`, '--nv-mao-h': `${grande ? 330 : 280}px` } as CSSProperties}
      >
        <div className="nv-tremor">
          <div className="nv-centro">
            <Carta carta="4c" largura={grande ? 64 : 56} />
            <div className="nv-rotulo-vira">
              <b>Vira 4</b>
              <br />
              manilhas: os 5
            </div>
          </div>
          <div className="nv-clarao" />
          <Mao key={chave} cartas={mao.cartas} W={W} larguraPalco={tamanho} topo={grande ? 136 : 118} reduzido={reduzido} aoAbrir={() => setAbertaEm(chave)} />
          <div className="nv-ceu" />
        </div>
      </div>
      <div className="nv-status" aria-live="polite">
        {proximaCurta ? (
          <>
            Já abriu nesta mão: reabrir toca o <b>PA curto</b>
          </>
        ) : (
          <>
            Primeira abertura: <b>PA completo</b>
          </>
        )}
      </div>
    </div>
  );
}

/* ================================================================== As 4 lado a lado */

const QUATRO = ['5o', '5e', '5c', '5p'];

function Fileira({ madeira, reduzido }: { madeira: boolean; reduzido: boolean }) {
  const [abertas, setAbertas] = useState([false, false, false, false]);
  const [fechou, setFechou] = useState(false);
  const vagas = useRef<(HTMLDivElement | null)[]>([]);
  const sessoes = useRef<Sessao[]>([]);
  const roteiro = useRef<Sessao | null>(null);

  useEffect(() => {
    const todas = QUATRO.map(() => new Sessao());
    const r = new Sessao();
    sessoes.current = todas;
    roteiro.current = r;
    return () => {
      r.cancelar();
      todas.forEach((s) => s.cancelar());
    };
  }, []);

  const pa = (i: number, fator = 1) => {
    const s = sessoes.current[i];
    const vaga = vagas.current[i];
    if (!s || !vaga) return;
    s.cancelar();
    if (reduzido) {
      const el = vaga.querySelector<HTMLElement>('.nv-estrela');
      if (el) {
        el.dataset.fase = 'viva';
        s.aoCancelar(() => delete el.dataset.fase);
      }
      return;
    }
    tocarPA(s, { vaga, forca: (i + 1) as Forca, curta: false, esc: 1, escalaVaga: 1, fator });
  };
  const abrir = (quais: number[]) => setAbertas((atual) => atual.map((v, i) => v || quais.includes(i)));
  const fecharTodas = () => {
    sessoes.current.forEach((s) => s.cancelar());
    setAbertas([false, false, false, false]);
  };

  const revelar = () => {
    const r = roteiro.current;
    if (!r) return;
    r.cancelar();
    fecharTodas();
    setFechou(true);
    let t = 350;
    QUATRO.forEach((_, i) => {
      r.depois(t, () => abrir([i]));
      r.depois(t + 90, () => pa(i));
      t += EFEITO[(i + 1) as Forca].duracao + 420;
    });
    t += 700;
    r.depois(t, fecharTodas);
    r.depois(t + 300, () => abrir([0, 1, 2, 3]));
    r.depois(t + 390, () => QUATRO.forEach((_, i) => pa(i, 0.5)));
  };

  const tocarUma = (i: number) => {
    roteiro.current?.cancelar();
    if (abertas[i]) {
      pa(i);
      return;
    }
    setFechou(true);
    abrir([i]);
    sessoes.current[i]?.depois(90, () => pa(i));
  };

  return (
    <section className="nv-secao-fileira" aria-label="As 4 manilhas lado a lado">
      <div className="nv-fileira-cabeca">
        <h2>As 4 lado a lado</h2>
        <button type="button" className="nv-botao nv-botao--forte" onClick={revelar}>
          Revelar as 4
        </button>
        <p className="nv-texto">Uma de cada vez, da mais fraca à mais forte, e depois as 4 juntas. Toque numa carta para repetir o PA dela.</p>
      </div>
      <div className="nv-fileira-rolagem">
        <div className={`tc nv-palco nv-fileira tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}`}>
          <div className="nv-tremor">
            <div className="nv-clarao" />
            {QUATRO.map((carta, i) => {
              const ef = EFEITO[(i + 1) as Forca];
              return (
                <div className="nv-fileira-item" key={carta}>
                  <Vaga
                    carta={carta}
                    W={104}
                    aberta={abertas[i]}
                    fechou={fechou}
                    refVaga={(el) => {
                      vagas.current[i] = el;
                    }}
                    aoTocar={() => tocarUma(i)}
                    estilo={{ '--nv-w': '104px', '--nv-e': 1 } as CSSProperties}
                  />
                  <div className="nv-fileira-nome">
                    {i + 1}. {ef.nome} {ef.simbolo}
                    <small>PA de {(ef.duracao / 1000).toLocaleString('pt-BR')} s</small>
                  </div>
                </div>
              );
            })}
            <div className="nv-ceu" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================== Página */

const LINHAS: { forca: Forca; texto: string; vivo: string }[] = [
  {
    forca: 1,
    texto: 'Um pulinho, o ouro reluz em estrelinhas sobre os naipes e losangos de ouro saltam da carta em arco.',
    vivo: 'aura dourada respirando e uma estrelinha que cintila de cada vez.',
  },
  {
    forca: 2,
    texto: 'A carta vem para a frente e as vizinhas recuam; uma lâmina de luz corta a carta na diagonal, ela se parte por um instante e solta faíscas de metal nas duas pontas; um brilho de aço percorre a face e a borda.',
    vivo: 'aro de aço; o brilho passa a cada 3 s e a ponta da lâmina reluz.',
  },
  {
    forca: 3,
    texto: 'A carta bate como um coração, tum-tum duas vezes; a cada batida sai uma onda vermelha, as vizinhas são empurradas e corações pequenos espirram.',
    vivo: 'continua batendo (tum-tum a cada 1,6 s) com uma onda leve e calor nas bordas.',
  },
  {
    forca: 4,
    texto: 'A carta explode: clarão que acende a mesa, onda de choque, a tela treme, as vizinhas são arremessadas para os lados, labaredas sobem por toda a borda e brasas voam.',
    vivo: 'fogo lambendo a borda e brasas subindo sem parar.',
  },
];

function Pagina() {
  const [maoId, setMaoId] = useState('zap');
  const [rodada, setRodada] = useState(0);
  const [madeira, setMadeira] = useState(false);
  const [simulado, setSimulado] = useState(false);
  const [sistema, setSistema] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [tamanho, setTamanho] = useState<360 | 320>(360);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mudou = () => setSistema(mq.matches);
    mq.addEventListener('change', mudou);
    return () => mq.removeEventListener('change', mudou);
  }, []);

  const reduzido = simulado || sistema;
  const mao = MAOS.find((m) => m.id === maoId) ?? MAOS[0];

  return (
    <div className={`tc nv${reduzido ? ' nv-reduzido' : ''}`}>
      <header>
        <h1>
          Manilhas: <span>Naipe vivo</span>
        </h1>
        <p className="nv-texto">
          Cada manilha ganha vida com o elemento do próprio naipe: <b>ouro</b> que reluz, <b>lâmina</b> que corta, <b>coração</b> que bate e <b>fogo</b> que
          explode. Cada degrau é maior que o anterior. Na primeira vez que a mão abre na rodada, a manilha dá o seu <b>PA!</b>; depois fica viva, mais calma,
          enquanto você segura. Reabrir toca um PA curto. Sem som (contaria à mesa); vibração só no Android.
        </p>
      </header>

      <div className="nv-principal">
        <Celular mao={mao} rodada={rodada} tamanho={tamanho} madeira={madeira} reduzido={reduzido} />

        <div className="nv-coluna-controles">
          <section className="nv-grupo" aria-label="Escolher a mão">
            <h3>Mão (vira 4, manilhas 5)</h3>
            <div className="nv-botoes">
              {MAOS.map((m) => (
                <button key={m.id} type="button" className="nv-botao" aria-pressed={m.id === maoId} onClick={() => setMaoId(m.id)}>
                  {m.rotulo}
                </button>
              ))}
              <button type="button" className="nv-botao nv-botao--forte" onClick={() => setRodada((r) => r + 1)}>
                Nova mão
              </button>
            </div>
          </section>

          <section className="nv-grupo" aria-label="Chaves">
            <h3>Chaves</h3>
            <div className="nv-chaves">
              <label className="nv-chave">
                <input type="checkbox" checked={madeira} onChange={(ev) => setMadeira(ev.target.checked)} />
                Mesa de madeira
              </label>
              <label className="nv-chave">
                <input type="checkbox" checked={reduzido} disabled={sistema} onChange={(ev) => setSimulado(ev.target.checked)} />
                Simular movimento reduzido{sistema ? ' (ligado no sistema)' : ''}
              </label>
              <label className="nv-chave">
                Celular
                <select value={tamanho} onChange={(ev) => setTamanho(Number(ev.target.value) === 320 ? 320 : 360)}>
                  <option value={360}>360 × 780</option>
                  <option value={320}>320 × 600</option>
                </select>
              </label>
            </div>
          </section>

          <section className="nv-grupo" aria-label="O efeito de cada manilha">
            <h3>Da mais fraca à mais forte</h3>
            <ul className="nv-lista">
              {LINHAS.map((l) => {
                const ef = EFEITO[l.forca];
                return (
                  <li key={l.forca} style={{ '--nv-cor-linha': ef.cor } as CSSProperties}>
                    <b>
                      {ef.nome} {ef.simbolo}
                    </b>{' '}
                    (PA de {(ef.duracao / 1000).toLocaleString('pt-BR')} s, curto {(ef.curta / 1000).toLocaleString('pt-BR')} s). {l.texto} <i>Viva:</i> {l.vivo}
                  </li>
                );
              })}
            </ul>
            <p className="nv-texto" style={{ marginTop: 10 }}>
              Sem ler nada: a manilha fica <b>mais alta</b> que as outras cartas (4, 8, 12 e 16 px, uma escada), a aura cresce e cada naipe tem a sua{' '}
              <b>forma</b>: estrelinhas, risco diagonal, ondas, fogo. A faixa com o apelido continua. Vibração: um toque; tic-SHING; tum-tum, tum-tum; BUM e
              tremor. Movimento reduzido: tudo parado, com as mesmas formas e a mesma escada.
            </p>
          </section>
        </div>
      </div>

      <Fileira key={reduzido ? 'r' : 'm'} madeira={madeira} reduzido={reduzido} />
    </div>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
