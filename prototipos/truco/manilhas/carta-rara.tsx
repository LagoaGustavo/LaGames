/**
 * Manilhas, direção 3: "Carta rara" (protótipo de movimento; nada daqui está em src/ ainda).
 *
 * A sensação de tirar uma carta rara. Na primeira vez que a mão da rodada abre, a manilha SALTA para
 * fora do leque, dá um lampejo e assenta com uma moldura de metal que sobe de raridade: bronze (pica-fumo),
 * prata (espadilha), ouro (copas) e lendária (zap: ouro vivo, diamantes no alto e embaixo, um fio de prisma e um
 * reflexo de prisma que passa pela carta, com uma coroa de raios de luz girando atrás). Sem fogo nenhum
 * (pedido do dono). Uma coluna de brilhos sob o índice conta a força (1 a 4) sem depender de cor nem de
 * leitura. Enquanto o dedo segura, o reflexo do metal (e uma leve inclinação da carta) acompanha o dedo.
 * Reabrir a mão na mesma rodada repete o PA, curto.
 *
 * Usa a Carta de verdade (src/games/truco/componentes/Carta.tsx) e põe o efeito por cima e em volta
 * dela. Desempenho: só transform e opacity animam (Web Animations no PA, CSS nos laços); luzes, raios,
 * anéis e o prisma são camadas já desenhadas, só movidas ou acesas; no máximo 30 faíscas por vez, em DOM,
 * que somem ao terminar. Sem som (contaria à mesa); vibração só onde existe (Android).
 */
import { StrictMode, memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as EventoDePonteiro, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import { FORCA_DA_MANILHA, lerCarta } from '../../../src/games/truco/cartas/pecas';
import { Carta } from '../../../src/games/truco/componentes/Carta';
import { registrarFontes } from '../../../src/games/truco/fontes';
import '../../../src/games/truco/truco.css';
import './carta-rara.css';

registrarFontes();

type Forca = 1 | 2 | 3 | 4;
/** Um quadro do salto: [fração do tempo, x, y (px numa carta de 104), escala, giro em graus]. */
type Quadro = readonly [number, number, number, number, number];
/** `brilhante`: estrela de pontas finas com o miolo branco (só o zap). */
type Forma = 'ponto' | 'estrela' | 'brilhante';

/** Vira 4 → as manilhas são os 5. */
const POSTO_DA_MANILHA = '5';
function forcaDe(carta: string): 0 | Forca {
  const lida = lerCarta(carta);
  return lida && lida.posto === POSTO_DA_MANILHA ? FORCA_DA_MANILHA[lida.naipe] : 0;
}

/* ================================================================== Os 4 níveis de raridade */

interface Nivel {
  apelido: string;
  metal: string;
  /** Duração do PA completo e do curto (reabrir), em ms. */
  dur: number;
  curto: number;
  /** Frações de `dur`: o alto do salto e o pouso (no zap, a batida na mesa). */
  pico: number;
  pouso: number;
  salto: readonly Quadro[];
  saltoCurto: readonly Quadro[];
  /** Quanto as vizinhas abrem espaço (px numa carta de 104). */
  empurra: number;
  particulas: number;
  particulasCurto: number;
  cores: readonly string[];
  formas: readonly Forma[];
  /** Vibração (ms ligado, desligado, ligado…): um toque por ponto de força, o do zap termina longo. */
  vibra: number[];
  vibraCurto: number[];
}

const NIVEIS: Record<Forca, Nivel> = {
  1: {
    apelido: 'Pica-fumo',
    metal: 'bronze',
    dur: 600,
    curto: 300,
    pico: 0.38,
    pouso: 0.62,
    salto: [[0, 0, 0, 1, 0], [0.12, 0, 3, 0.96, 0], [0.38, 0, -26, 1.12, -3], [0.62, 0, -5, 1.02, 1], [0.8, 0, 1, 0.995, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -10, 1.04, -1], [0.7, 0, 1, 0.99, 0], [1, 0, 0, 1, 0]],
    empurra: 0,
    particulas: 6,
    particulasCurto: 0,
    cores: ['#F6D9B5', '#E2B07E', '#C98E5A'],
    formas: ['ponto', 'ponto', 'estrela'],
    vibra: [35],
    vibraCurto: [15],
  },
  2: {
    apelido: 'Espadilha',
    metal: 'prata',
    dur: 850,
    curto: 380,
    pico: 0.35,
    pouso: 0.8,
    salto: [[0, 0, 0, 1, 0], [0.1, 0, 3, 0.95, 0], [0.35, 0, -44, 1.2, 5], [0.5, 0, -38, 1.19, -2], [0.62, 0, -40, 1.19, 1], [0.8, 0, 3, 0.98, 0], [0.9, 0, -3, 1.01, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -16, 1.06, 2], [0.7, 0, 2, 0.99, 0], [1, 0, 0, 1, 0]],
    empurra: 8,
    particulas: 12,
    particulasCurto: 4,
    cores: ['#FFFFFF', '#E3E9ED', '#C3CDD4'],
    formas: ['estrela', 'estrela', 'ponto'],
    vibra: [30, 50, 50],
    vibraCurto: [20],
  },
  3: {
    apelido: 'Copas',
    metal: 'ouro',
    dur: 1100,
    curto: 460,
    pico: 0.3,
    pouso: 0.8,
    salto: [[0, 0, 0, 1, 0], [0.08, 0, 4, 0.95, 0], [0.3, 0, -62, 1.3, -7], [0.42, 0, -56, 1.29, 4], [0.52, 0, -59, 1.3, -2], [0.62, 0, -55, 1.29, 1], [0.8, 0, 5, 0.97, 0], [0.9, 0, -4, 1.02, 0], [1, 0, 0, 1, 0]],
    saltoCurto: [[0, 0, 0, 1, 0], [0.35, 0, -22, 1.09, -3], [0.7, 0, 2, 0.985, 0], [1, 0, 0, 1, 0]],
    empurra: 15,
    particulas: 20,
    particulasCurto: 6,
    cores: ['#FFF6D8', '#FFE07A', '#F2BF2E', '#FFFFFF'],
    formas: ['estrela', 'ponto', 'estrela'],
    vibra: [35, 40, 35, 40, 70],
    vibraCurto: [25, 40, 25],
  },
  4: {
    apelido: 'Zap',
    metal: 'lendária',
    dur: 1400,
    curto: 600,
    pico: 0.28,
    pouso: 0.58,
    salto: [
      [0, 0, 0, 1, 0],
      [0.03, -2, 2, 0.97, -1.5],
      [0.06, 2, 3, 0.96, 1.5],
      [0.09, -2, 3, 0.96, -1.5],
      [0.12, 2, 4, 0.95, 1.5],
      [0.15, 0, 4, 0.95, 0],
      [0.28, 0, -86, 1.42, 8],
      [0.36, 0, -80, 1.4, -4],
      [0.44, 1, -84, 1.41, 3],
      [0.5, 0, -80, 1.4, -1],
      [0.58, 0, 8, 0.96, 0],
      [0.66, 0, -10, 1.05, 0],
      [0.76, 0, 3, 0.99, 0],
      [0.86, 0, -2, 1.01, 0],
      [1, 0, 0, 1, 0],
    ],
    saltoCurto: [[0, 0, 0, 1, 0], [0.08, -1.5, 1, 0.98, -1], [0.14, 1.5, 1, 0.98, 1], [0.35, 0, -30, 1.12, 4], [0.7, 0, 3, 0.98, 0], [1, 0, 0, 1, 0]],
    empurra: 22,
    particulas: 30,
    particulasCurto: 8,
    // Só ouro, creme e branco: fora do contorno da carta não vai matiz de prisma (nem vermelho de fogo).
    cores: ['#FFFFFF', '#FFF6D8', '#FFE59A', '#F2BF2E'],
    formas: ['brilhante', 'brilhante', 'estrela'],
    vibra: [40, 30, 40, 30, 60, 40, 180],
    vibraCurto: [30, 30, 60],
  },
};

/** No máximo 30 faíscas na tela de uma vez (2 manilhas ou as 4 juntas dividem a conta). */
const TETO_DE_FAISCAS = 30;

function vibrar(padrao: number[]): void {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  // Sem um toque de verdade antes, o navegador recusa (e reclama no console).
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate(padrao);
  } catch {
    /* sem vibração: tudo bem */
  }
}

/* ================================================================== O PA (Web Animations) */

interface PedidoDePA {
  /** O `.cr-slot` da manilha (o efeito procura as camadas dentro dele). */
  slot: HTMLElement;
  /** A aura atrás da mão (`.cr-aura`), quando houver. */
  aura: HTMLElement | null;
  /** O `.cr-salto` das cartas comuns ao lado, que abrem espaço; `lado` −1 esquerda, 1 direita. */
  vizinhos: { el: HTMLElement; lado: number }[];
  /** Camada das faíscas (por cima de tudo). */
  faiscas: HTMLElement | null;
  /** O que treme na batida do zap. */
  tremor: HTMLElement | null;
  /** Véu que escurece a mesa no PA do copas e do zap. */
  escurece: HTMLElement | null;
  forca: Forca;
  curto: boolean;
  reduzido: boolean;
  atraso: number;
  particulas: number;
  /** largura da carta / 104 */
  escala: number;
}

/** Toca o PA de uma manilha e devolve o que cancela tudo (a mão fechou, a mão mudou). */
function tocarPA(p: PedidoDePA): () => void {
  const n = NIVEIS[p.forca];
  const f = p.forca;
  const k = p.escala;
  const animacoes: Animation[] = [];
  const relogios: number[] = [];
  const soltas: HTMLElement[] = [];
  const um = (seletor: string) => p.slot.querySelector<HTMLElement>(seletor);
  const todos = (seletor: string) => Array.from(p.slot.querySelectorAll<HTMLElement>(seletor));
  const animar = (el: Element | null | undefined, quadros: Keyframe[], duracao: number, atraso = 0, easing = 'linear', fill: FillMode = 'backwards') => {
    if (el) animacoes.push(el.animate(quadros, { duration: duracao, delay: p.atraso + Math.max(0, atraso), easing, fill }));
  };
  const depois = (ms: number, fazer: () => void) => {
    relogios.push(window.setTimeout(fazer, p.atraso + Math.max(0, ms)));
  };
  const cancelar = () => {
    animacoes.forEach((a) => a.cancel());
    relogios.forEach((r) => window.clearTimeout(r));
    soltas.forEach((el) => el.remove());
    delete p.slot.dataset.pa;
    delete p.slot.dataset.viva;
  };
  delete p.slot.dataset.viva;
  const auraDentro = p.aura?.querySelector<HTMLElement>('.cr-aura-in') ?? null;

  /* ---------- Movimento reduzido: nada salta nem voa; a moldura, os brilhos e a aura só aparecem. ---------- */
  if (p.reduzido) {
    animar(um('.cr-moldura'), [{ opacity: 0 }, { opacity: 1 }], 220);
    todos('.cr-estrela').forEach((el, i) => animar(el, [{ opacity: 0 }, { opacity: 1 }], 150, 140 + i * 120));
    animar(auraDentro, [{ opacity: 0 }, { opacity: 1 }], 320);
    depois(500, () => {
      p.slot.dataset.viva = '';
    });
    return cancelar;
  }

  const D = p.curto ? n.curto : n.dur;
  const tp = Math.round(D * (p.curto ? 0.35 : n.pico)); // alto do salto
  const ts = Math.round(D * (p.curto ? 0.7 : n.pouso)); // pouso (zap: a batida)

  /* ---------- 1. O salto: agacha, dispara para fora do leque, paira, assenta. ---------- */
  const lista = p.curto ? n.saltoCurto : n.salto;
  const quadros: Keyframe[] = lista.map(([offset, x, y, s, r], i) => {
    const prox = lista[i + 1];
    // subindo: sai rápido e freia; descendo: acelera (gravidade); de lado (tremor): suave
    const easing = !prox ? 'linear' : prox[2] < y - 0.5 ? 'cubic-bezier(.2,.9,.3,1)' : prox[2] > y + 0.5 ? 'cubic-bezier(.55,0,.85,.45)' : 'ease-in-out';
    return { offset, easing, transform: `translate(${(x * k).toFixed(1)}px, ${(y * k).toFixed(1)}px) scale(${s}) rotate(${r}deg)` };
  });
  if (p.atraso === 0) p.slot.dataset.pa = String(f);
  else depois(0, () => (p.slot.dataset.pa = String(f)));
  animar(um('.cr-salto'), quadros, D);
  // Volta para a sua altura no leque quando já assentou (a vizinha da direita torna a cobrir o canto).
  depois(Math.max(ts, D * 0.82), () => delete p.slot.dataset.pa);

  /* ---------- 2. As vizinhas abrem espaço (só no PA completo; quem empurra é a manilha mais forte). ---------- */
  if (!p.curto && n.empurra) {
    const volta = Math.max(n.pico + 0.05, n.pouso - 0.12);
    for (const v of p.vizinhos) {
      animar(
        v.el,
        [
          { offset: 0, transform: 'none', easing: 'cubic-bezier(.2,.9,.3,1)' },
          { offset: n.pico, transform: `translateX(${(v.lado * n.empurra * k).toFixed(1)}px) rotate(${v.lado * 3}deg)`, easing: 'ease-in-out' },
          { offset: volta, transform: `translateX(${(v.lado * n.empurra * k * 0.8).toFixed(1)}px) rotate(${v.lado * 2}deg)`, easing: 'cubic-bezier(.5,0,.7,1)' },
          { offset: Math.min(0.97, n.pouso + 0.06), transform: `translateX(${(-v.lado * 2 * k).toFixed(1)}px)`, easing: 'ease-out' },
          { offset: 1, transform: 'none' },
        ],
        D,
      );
    }
  }

  /* ---------- 3. A mesa escurece um instante (copas e zap): a carta é a única luz. ---------- */
  if (!p.curto && f >= 3 && p.escurece) {
    const alvo = f === 4 ? 0.55 : 0.3;
    animar(p.escurece, [{ opacity: 0 }, { opacity: alvo, offset: n.pico }, { opacity: alvo, offset: n.pouso }, { opacity: 0 }], D + 200, 0, 'ease-in-out');
  }

  /* ---------- 4. O lampejo atrás da carta: clarão, anéis e (copas, zap) raios de rótulo antigo. ---------- */
  animar(
    um('.cr-flash'),
    [{ opacity: 0, transform: 'scale(.3)' }, { opacity: f === 1 ? 0.75 : 1, transform: 'scale(1)', offset: 0.28 }, { opacity: 0, transform: `scale(${(1.2 + 0.12 * f).toFixed(2)})` }],
    p.curto ? 280 : 320 + 70 * f,
    tp - 60,
    'ease-out',
  );
  // Anéis e onda nascem visíveis: sem 'backwards' (senão ficam acesos, parados, durante o atraso; a onda do
  // zap aparecia sob a carta desde o começo do PA até a batida). Fora da animação valem a opacidade 0 do CSS.
  todos('.cr-anel').forEach((el, i) => {
    if (p.curto && i > 0) return;
    animar(el, [{ opacity: 0.95, transform: 'scale(.35)' }, { opacity: 0, transform: `scale(${(1.8 + 0.25 * f).toFixed(2)})` }], (p.curto ? 380 : 460) + 60 * f, tp - 40 + i * 120, 'cubic-bezier(.1,.7,.3,1)', 'none');
  });
  animar(
    um('.cr-raios-pa'),
    [{ opacity: 0, transform: 'scale(.5) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.05) rotate(10deg)', offset: 0.3 }, { opacity: 0, transform: `scale(1.4) rotate(${f === 4 ? 45 : 25}deg)` }],
    p.curto ? 420 : 560 + 120 * (f - 2),
    tp - 80,
    'ease-out',
  );

  /* ---------- 5. A moldura de raridade "carimba" na carta, os brilhos contam 1, 2, 3, 4 e um reflexo cruza. ---------- */
  animar(
    um('.cr-moldura'),
    [{ opacity: 0, transform: `scale(${p.curto ? 1.06 : 1.18})` }, { opacity: 1, transform: 'scale(.97)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }],
    p.curto ? 200 : 300,
    tp - 40,
    'cubic-bezier(.2,.8,.3,1)',
  );
  todos('.cr-estrela').forEach((el, i) =>
    animar(
      el,
      [{ opacity: 0, transform: 'scale(0) rotate(-120deg)' }, { opacity: 1, transform: 'scale(1.7) rotate(12deg)', offset: 0.55 }, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
      p.curto ? 180 : 280,
      (p.curto ? tp : tp + 70) + i * (p.curto ? 45 : f === 4 ? 115 : 95),
      'ease-out',
    ),
  );
  // No zap, quem cruza a carta é o reflexo de prisma (com o seu miolo branco), mais largo e mais demorado,
  // enquanto ela paira no alto; nas outras, o relâmpago branco.
  const prisma = um('.cr-prisma');
  if (prisma) animar(prisma, [{ transform: 'translateX(-170%) rotate(20deg)' }, { transform: 'translateX(250%) rotate(20deg)' }], p.curto ? 420 : 640, p.curto ? tp - 40 : tp - 60, 'cubic-bezier(.35,0,.35,1)');
  // No curto, o relâmpago termina antes do PA: se ainda corresse quando o laço CSS do relâmpago começa (D + 30),
  // o Chrome deixava o laço fora do compositor (a pica-fumo, com 300 ms, passava do ponto).
  else animar(um('.cr-relampago'), [{ transform: 'translateX(-360%) rotate(20deg)' }, { transform: 'translateX(680%) rotate(20deg)' }], p.curto ? Math.min(260, D - tp) : 300 + 40 * f, tp, 'cubic-bezier(.4,0,.2,1)');

  /* ---------- 6. Zap: na batida a mesa treme, corre uma onda e a coroa de raios estoura atrás da mão (passo 7). ---------- */
  if (f === 4 && !p.curto) {
    animar(
      p.tremor,
      [{ transform: 'none' }, { transform: 'translate(-5px, 3px)' }, { transform: 'translate(4px, -3px)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, -1px)' }, { transform: 'none' }],
      320,
      ts,
      'linear',
      'none',
    );
    animar(p.aura?.querySelector('.cr-onda'), [{ opacity: 0.95, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(2.6)' }], 700, ts - 10, 'cubic-bezier(.1,.7,.3,1)', 'none');
  }

  /* ---------- 7. A aura atrás da mão acende (e fica, em laço leve). No zap ela estoura na batida: a coroa de
     raios nasce pequena, passa do tamanho e assenta. ---------- */
  const acende = p.curto ? tp : f === 4 ? ts - 40 : f === 3 ? tp + 180 : tp + 60;
  if (f === 4 && !p.curto)
    animar(auraDentro, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.14)', offset: 0.42 }, { opacity: 1, transform: 'scale(1)' }], 720, acende, 'cubic-bezier(.2,.8,.3,1)');
  else animar(auraDentro, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], p.curto ? 260 : 520, acende, 'ease-out');

  /* ---------- 8. Faíscas, proporcionais à raridade (zap: 2/3 no alto, 1/3 de estrelas na batida). ---------- */
  const soltar = (qtd: number, modo: 'pico' | 'pouso') => {
    const camada = p.faiscas;
    const salto = um('.cr-salto');
    if (!camada || !salto || qtd <= 0) return;
    const rc = camada.getBoundingClientRect();
    const rs = salto.getBoundingClientRect(); // já com o salto aplicado: sai de onde a carta está
    const ox = rs.left + rs.width / 2 - rc.left;
    const oy = (modo === 'pico' ? rs.top + rs.height * 0.45 : rs.bottom - rs.height * 0.2) - rc.top;
    for (let i = 0; i < qtd; i++) {
      const forma = n.formas[i % n.formas.length]!;
      const cor = n.cores[Math.floor(Math.random() * n.cores.length)]!;
      const tam = (forma === 'brilhante' ? 11 + Math.random() * 8 : 6 + Math.random() * 8) * (0.85 + 0.08 * f) * Math.max(0.75, k);
      const el = document.createElement('span');
      el.className = `cr-faisca cr-faisca--${forma}`;
      el.style.cssText = `left:${ox}px;top:${oy}px;width:${tam}px;height:${tam}px;margin:${-tam / 2}px 0 0 ${-tam / 2}px;--c:${cor}`;
      let ang: number;
      let dist: number;
      let queda: number;
      if (modo === 'pico') {
        ang = -90 + (Math.random() * 2 - 1) * (f >= 3 ? 115 : 85);
        dist = (34 + 14 * f + Math.random() * (30 + 20 * f)) * k;
        queda = 14 + Math.random() * 26;
      } else {
        // Na batida do zap: estrelas espirram rente à mesa, para os dois lados.
        ang = Math.random() < 0.5 ? 180 + Math.random() * 30 : -Math.random() * 30;
        dist = (60 + Math.random() * 70) * k;
        queda = -(12 + Math.random() * 34);
      }
      const rad = (ang * Math.PI) / 180;
      const dx = Math.cos(rad) * dist;
      const dy = Math.sin(rad) * dist;
      const giro = (Math.random() * 2 - 1) * 300;
      const anim = el.animate(
        [
          { transform: 'translate(0px, 0px) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: `translate(${(dx * 0.72).toFixed(1)}px, ${(dy * 0.72).toFixed(1)}px) scale(1) rotate(${(giro * 0.6).toFixed(0)}deg)`, opacity: 1, offset: 0.4 },
          { transform: `translate(${dx.toFixed(1)}px, ${(dy + queda).toFixed(1)}px) scale(.15) rotate(${giro.toFixed(0)}deg)`, opacity: 0 },
        ],
        { duration: 620 + Math.random() * 380 + f * 50, delay: Math.random() * 70, easing: 'cubic-bezier(.12,.7,.3,1)', fill: 'backwards' },
      );
      anim.onfinish = () => el.remove();
      camada.appendChild(el);
      soltas.push(el);
      animacoes.push(anim);
    }
  };
  if (p.particulas > 0) {
    const naBatida = f === 4 && !p.curto ? Math.round(p.particulas / 3) : 0;
    depois(tp - 30, () => soltar(p.particulas - naBatida, 'pico'));
    if (naBatida) depois(ts, () => soltar(naBatida, 'pouso'));
  }

  /* ---------- 9. Terminado o PA: os laços calmos (relâmpago ou prisma de tempos em tempos, cintilas, raios). ---------- */
  depois(D + 30, () => {
    // As animações do PA que já terminaram saem do elemento: o Chrome não manda para o compositor um laço
    // CSS num elemento que ainda guarda outra animação da mesma propriedade (o relâmpago do PA travava o
    // relâmpago calmo no thread principal, quadro a quadro, enquanto o dedo segurasse). Por isso o laço só
    // começa quando o relâmpago (ou o prisma) do PA terminou de fato: com a CPU lenta, as animações começam
    // um quadro longo depois do relógio, e em D + 30 ainda podiam estar correndo.
    const noMesmoElemento = animacoes.filter(
      (a) => a.playState === 'running' && a.effect instanceof KeyframeEffect && !!a.effect.target?.matches('.cr-relampago, .cr-prisma'),
    );
    Promise.all(noMesmoElemento.map((a) => a.finished)).then(
      () => {
        animacoes.forEach((a) => {
          if (a.playState === 'finished') a.cancel();
        });
        p.slot.dataset.viva = '';
      },
      () => undefined, // a mão fechou antes: o cancelar já limpou tudo
    );
  });
  return cancelar;
}

/** O reflexo e a leve inclinação seguem o dedo (ou o mouse), só nas manilhas abertas. */
function seguirDedo(slots: readonly (HTMLElement | null)[], cx: number, cy: number, largura: number): void {
  for (const slot of slots) {
    if (!slot || !slot.querySelector('.cr-salto:not(.cr-fechada) .cr-raridade')) continue;
    const r = slot.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (cx - (r.left + r.width / 2)) / (largura * 1.3)));
    const dy = Math.max(-1, Math.min(1, (cy - (r.top + r.height / 2)) / (largura * 1.6)));
    const inclina = slot.querySelector<HTMLElement>('.cr-inclina');
    if (inclina) inclina.style.transform = `rotateY(${(dx * 12).toFixed(2)}deg) rotateX(${(-dy * 8).toFixed(2)}deg)`;
    const t = `translateX(${(dx * 80 - 10).toFixed(1)}%) rotate(18deg)`;
    slot.querySelectorAll<HTMLElement>('.cr-reflexo-tinta, .cr-reflexo-luz').forEach((el) => {
      el.style.transform = t;
    });
  }
}
function largarDedo(slots: readonly (HTMLElement | null)[]): void {
  for (const slot of slots) {
    slot?.querySelectorAll<HTMLElement>('.cr-inclina, .cr-reflexo-tinta, .cr-reflexo-luz').forEach((el) => {
      el.style.transform = '';
    });
  }
}

/* ================================================================== Desenhos (SVG) */

/** Brilho de 4 pontas (as faíscas, a coluna de força e as cintilas). */
const ESTRELA = 'M0 -11C1.4 -3.6 3.6 -1.4 11 0C3.6 1.4 1.4 3.6 0 11C-1.4 3.6 -3.6 1.4 -11 0C-3.6 -1.4 -1.4 -3.6 0 -11Z';
const GRADIENTE: Record<Forca, string> = { 1: 'cr-g-bronze', 2: 'cr-g-prata', 3: 'cr-g-ouro', 4: 'cr-g-lendaria' };
const TINTA_DA_BORDA: Record<Forca, string> = { 1: '#4a2c14', 2: '#3c464d', 3: '#5c3d05', 4: '#3b2c00' };
const CANTOS = ['', 'translate(100 0) scale(-1 1)', 'translate(0 140) scale(1 -1)', 'translate(100 140) scale(-1 -1)'];
const TACHAS: readonly [number, number][] = [[2.6, 2.6], [97.4, 2.6], [2.6, 137.4], [97.4, 137.4], [2.6, 70], [97.4, 70]];

/** Retângulo da carta (100 × 140) recuado `i` (negativo: por fora). */
const caixa = (i: number) => ({ x: i, y: i, width: 100 - 2 * i, height: 140 - 2 * i, rx: Math.max(8 - i, 1.5) });
/** Fio interno que para acima da faixa do apelido (y 118): a faixa vira a placa da moldura. */
function fioInterno(i: number, ate = 116): string {
  const r = Math.max(8 - i, 2.5);
  return `M${i} ${ate}V${i + r}Q${i} ${i} ${i + r} ${i}H${100 - i - r}Q${100 - i} ${i} ${100 - i} ${i + r}V${ate}`;
}
const losango = (x: number, y: number, r: number) => `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`;
/** Cantoneira de metal abraçando a quina por fora (o: borda de fora, i: de dentro, L: braço). */
function cantoneira(L: number, o: number, i: number): string {
  return `M${o} ${L}V${o + 5}Q${o} ${o} ${o + 5} ${o}H${L}V${i}H${i + 4}Q${i} ${i} ${i} ${i + 4}V${L}Z`;
}
/** Raios de rótulo antigo (o "sunburst" das embalagens de boteco). */
function raios(quantos: number, abertura: number): string[] {
  const ponto = (graus: number) => {
    const a = (graus * Math.PI) / 180;
    return `${(Math.cos(a) * 50).toFixed(2)} ${(Math.sin(a) * 50).toFixed(2)}`;
  };
  return Array.from({ length: quantos }, (_, i) => {
    const meio = (i * 360) / quantos;
    const meia = (180 / quantos) * abertura;
    return `M0 0L${ponto(meio - meia)}L${ponto(meio + meia)}Z`;
  });
}
const RAIOS_12 = raios(12, 0.42);
const RAIOS_16 = raios(16, 0.4);
/** Os fachos finos e compridos da coroa do zap (giram ao contrário dos raios largos). */
const RAIOS_FINOS = raios(8, 0.13);

/**
 * Prisma, do rosa ao amarelo e de volta, sem passar pelo laranja (matiz 15° a 45°: o da dupla laranja).
 * O rosa e o amarelo nunca ficam lado a lado (o meio dos dois seria laranja), e a faixa que passa não cobre o
 * ouro da moldura (o rosa por cima do ouro também dá laranja): só o creme da carta.
 */
const PRISMA: readonly string[] = ['#FF6FA8', '#B98BFF', '#8C9BFF', '#5FD8E0', '#7EDB8A', '#EEE36A'];

/** Gradientes do metal, uma vez na página (as molduras e os brilhos usam por id). */
function DefsRaras() {
  const parada = (lista: [number, string][]) => lista.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />);
  return (
    <svg className="cr-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cr-g-bronze" x1="0" y1="0" x2="1" y2="1">
          {parada([[0, '#5E3A1C'], [0.22, '#B07A45'], [0.38, '#F3D0A2'], [0.55, '#9A6234'], [0.75, '#DDA56C'], [1, '#6B4322']])}
        </linearGradient>
        <linearGradient id="cr-g-prata" x1="0" y1="0" x2="1" y2="1">
          {parada([[0, '#6F7B84'], [0.2, '#C9D2D8'], [0.36, '#FFFFFF'], [0.55, '#98A4AC'], [0.75, '#E6ECF0'], [1, '#75818A']])}
        </linearGradient>
        <linearGradient id="cr-g-ouro" x1="0" y1="0" x2="1" y2="1">
          {parada([[0, '#8A5A08'], [0.2, '#E0A820'], [0.36, '#FFF0B0'], [0.52, '#F2BF2E'], [0.72, '#FFE07A'], [1, '#9A6A10']])}
        </linearGradient>
        {/* Ouro vivo: mais amarelo, com mais faixas e um branco no meio (o ouro do copas puxa para o cobre); os escuros ficam no ouro (matiz ≥ 44°). */}
        <linearGradient id="cr-g-lendaria" x1="0" y1="0" x2="0.6" y2="1">
          {parada([[0, '#FFF3C4'], [0.1, '#F2BF2E'], [0.22, '#8A6A00'], [0.36, '#E8C440'], [0.48, '#FFFFFF'], [0.58, '#FFE07A'], [0.72, '#9C7600'], [0.86, '#F2BF2E'], [1, '#6E5400']])}
        </linearGradient>
        <linearGradient id="cr-g-prisma" x1="0" y1="0" x2="1" y2="1">
          {parada([...PRISMA, ...PRISMA.slice(0, -1).reverse()].map((c, i, todas) => [i / (todas.length - 1), c] as [number, string]))}
        </linearGradient>
        <linearGradient id="cr-g-clara-3" x1="0" y1="0" x2="1" y2="1">
          {parada([[0, '#FFF3C2'], [0.4, '#FFFFFF'], [0.7, '#FFE89A'], [1, '#FFF8DC']])}
        </linearGradient>
        <linearGradient id="cr-g-clara-4" x1="0" y1="0" x2="0.6" y2="1">
          {parada([[0, '#FFFFFF'], [0.35, '#FFE59A'], [0.6, '#FFFFFF'], [1, '#FFE59A']])}
        </linearGradient>
        <radialGradient id="cr-r-ouro" cx="0" cy="0" r="50" gradientUnits="userSpaceOnUse">
          <stop offset="0.12" stopColor="#FFF0B0" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#F2BF2E" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F2BF2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cr-r-creme" cx="0" cy="0" r="50" gradientUnits="userSpaceOnUse">
          <stop offset="0.12" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#FFF1B8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFE59A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cr-r-cintila">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cr-r-astro">
          <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#FFE07A" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F2BF2E" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Raios de luz: 12 de ouro (copas); 16 de ouro e creme alternados (zap); `finos`, os 8 fachos da coroa do zap. */
function Raios({ forca, finos = false }: { forca: 3 | 4; finos?: boolean }) {
  const lista = finos ? RAIOS_FINOS : forca === 4 ? RAIOS_16 : RAIOS_12;
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      {lista.map((d, i) => (
        <path key={i} d={d} fill={finos || (forca === 4 && i % 2) ? 'url(#cr-r-creme)' : 'url(#cr-r-ouro)'} />
      ))}
    </svg>
  );
}

/**
 * Os diamantes da moldura do zap, montados na borda (centro x 50): o grande no alto e um menor embaixo, sob
 * a faixa do apelido. Quatro facetas de luz (creme, branco, mostarda e ouro claro) e o contorno de tinta.
 */
const DIAMANTES: readonly (readonly [number, number, number])[] = [
  [-0.6, 7, 6],
  [140.4, 4.6, 3.9],
];
function Diamante({ viva }: { viva: boolean }) {
  return (
    <g>
      {DIAMANTES.map(([y, rx, ry]) => {
        const x = 50;
        const contorno = `M${x} ${y - ry}L${x + rx} ${y}L${x} ${y + ry}L${x - rx} ${y}Z`;
        if (viva) return <path key={y} d={contorno} fill="url(#cr-g-clara-4)" />;
        const facetas: [string, string][] = [
          [`M${x} ${y - ry}L${x - rx} ${y}L${x} ${y}Z`, '#FFF6D8'],
          [`M${x} ${y - ry}L${x + rx} ${y}L${x} ${y}Z`, '#FFFFFF'],
          [`M${x} ${y + ry}L${x - rx} ${y}L${x} ${y}Z`, '#F2BF2E'],
          [`M${x} ${y + ry}L${x + rx} ${y}L${x} ${y}Z`, '#FFE07A'],
        ];
        return (
          <g key={y}>
            {facetas.map(([d, cor]) => (
              <path key={cor} d={d} fill={cor} />
            ))}
            <path d={contorno} fill="none" stroke="#1b1b1b" strokeWidth="0.8" strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
}

/**
 * A moldura de raridade, desenhada na caixa da carta (100 × 140) com folga de 6 por fora:
 * 1 bronze: um fio · 2 prata: dois fios e tachas · 3 ouro: aro por fora e cantoneiras ·
 * 4 lendária: ouro vivo, aro mais grosso, cantoneiras grandes de ponta de lança, diamantes no alto e embaixo e o
 * fio de dentro em prisma (o prisma fica dentro do contorno da carta). Nunca encosta no índice (x, y ≥ 6).
 * `viva`: a cópia clara que pulsa por cima (copas devagar, zap mais vivo).
 */
function Moldura({ forca, viva = false }: { forca: Forca; viva?: boolean }) {
  const metal = viva ? `url(#cr-g-clara-${forca})` : `url(#${GRADIENTE[forca]})`;
  const tinta = TINTA_DA_BORDA[forca];
  const largura = [3.2, 3.4, 3.6, 3.9][forca - 1]!;
  const aro = forca === 4 ? { i: -2.3, w: 2.6, tinta: -4.2, tw: 1 } : { i: -1.6, w: 2, tinta: -3.1, tw: 0.9 };
  const L = forca === 4 ? 22 : 15;
  const o = forca === 4 ? -4.4 : -3.2;
  const d = forca === 4 ? 1.7 : 1.5;
  const meio = (o + d) / 2;
  return (
    <svg className={viva ? 'cr-moldura-viva' : 'cr-moldura'} viewBox="-6 -6 112 152" aria-hidden="true" focusable="false">
      {forca >= 3 && (
        <>
          {!viva && <rect {...caixa(aro.tinta)} fill="none" stroke="#1b1b1b" strokeWidth={aro.tw} />}
          <rect {...caixa(aro.i)} fill="none" stroke={metal} strokeWidth={aro.w} />
        </>
      )}
      <rect {...caixa(2.1)} fill="none" stroke={metal} strokeWidth={largura} />
      {!viva && <rect {...caixa(2.1 + largura / 2 + 0.25)} fill="none" stroke={tinta} strokeOpacity="0.5" strokeWidth="0.45" />}
      {forca >= 2 && !(forca === 4 && viva) && (
        <path
          d={fioInterno(forca === 2 ? 5.1 : forca === 3 ? 5.3 : 5.25)}
          fill="none"
          stroke={forca === 4 ? 'url(#cr-g-prisma)' : metal}
          strokeWidth={forca === 2 ? 0.9 : forca === 3 ? 1.1 : 1.4}
          strokeLinecap="round"
        />
      )}
      {forca === 2 && !viva && TACHAS.map(([x, y]) => <path key={`${x}-${y}`} d={losango(x, y, 2.1)} fill={metal} stroke={tinta} strokeWidth="0.5" />)}
      {forca >= 3 &&
        CANTOS.map((t) => (
          <g key={t} transform={t || undefined}>
            <path d={cantoneira(L, o, d)} fill={metal} stroke={viva ? 'none' : '#1b1b1b'} strokeWidth="0.7" strokeLinejoin="round" />
            {forca === 3 ? (
              <>
                <circle cx={L + 1.7} cy={meio} r="1.8" fill={metal} stroke={viva ? 'none' : '#1b1b1b'} strokeWidth="0.6" />
                <circle cx={meio} cy={L + 1.7} r="1.8" fill={metal} stroke={viva ? 'none' : '#1b1b1b'} strokeWidth="0.6" />
              </>
            ) : (
              <>
                <path d={`M${L} ${o}L${L + 5.5} ${meio}L${L} ${d}Z`} fill={metal} stroke={viva ? 'none' : '#1b1b1b'} strokeWidth="0.6" strokeLinejoin="round" />
                <path d={`M${o} ${L}L${meio} ${L + 5.5}L${d} ${L}Z`} fill={metal} stroke={viva ? 'none' : '#1b1b1b'} strokeWidth="0.6" strokeLinejoin="round" />
              </>
            )}
          </g>
        ))}
      {forca === 4 && <Diamante viva={viva} />}
    </svg>
  );
}

/** Coluna de brilhos sob o índice (x 10–23, y 61–111: livre em toda carta de número; a faixa começa em 118). */
const Y_DA_ESTRELA = (i: number) => 67 + i * 12.5;

/**
 * Cintilas em volta da moldura (x em % da largura, y na caixa de 140): espadilha 2 e copas 3, de luz; zap 6
 * estrelas douradas, maiores e mais demoradas, todas longe do índice (x 6–27, y 6–60) e dos diamantes.
 */
const CINTILAS: Record<2 | 3 | 4, { x: number; y: number; atraso: number }[]> = {
  2: [{ x: 50, y: -1, atraso: 0 }, { x: -1, y: 34, atraso: 1.3 }],
  3: [{ x: 50, y: -1, atraso: 0 }, { x: -1, y: 34, atraso: 0.85 }, { x: -1, y: 104, atraso: 1.7 }],
  4: [
    { x: 72, y: -7, atraso: 0 },
    { x: 104, y: 44, atraso: 0.4 },
    { x: -4, y: 82, atraso: 0.8 },
    { x: 104, y: 112, atraso: 1.2 },
    { x: 30, y: -7, atraso: 1.6 },
    { x: -3, y: 130, atraso: 2.0 },
  ],
};

/** Tudo o que fica por cima da carta aberta da manilha. */
const Raridade = memo(function Raridade({ forca }: { forca: Forca }) {
  return (
    <div className="cr-raridade" aria-hidden="true">
      <Moldura forca={forca} />
      {forca >= 3 && <Moldura forca={forca} viva />}
      <div className="cr-brilho">
        <span className="cr-reflexo-tinta" />
      </div>
      {forca === 4 && (
        // O reflexo de prisma: uma faixa já pintada que só anda (transform), presa no creme da carta: dentro do
        // aro de ouro (rosa sobre ouro dava salmão), acima da faixa do apelido e fora do canto do índice.
        <div className="cr-brilho cr-brilho--prisma">
          <span className="cr-prisma" />
        </div>
      )}
      <div className="cr-brilho cr-brilho--luz">
        <span className="cr-reflexo-luz" />
        <span className="cr-relampago" />
      </div>
      {Array.from({ length: forca }, (_, i) => (
        <svg key={i} className="cr-estrela" style={{ top: `${(((Y_DA_ESTRELA(i) - 6.25) / 140) * 100).toFixed(3)}%` }} viewBox="-12 -12 24 24" focusable="false">
          <path d={ESTRELA} fill={`url(#${GRADIENTE[forca]})`} stroke="#1b1b1b" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ))}
      {forca >= 2 &&
        CINTILAS[forca as 2 | 3 | 4].map((c, i) => (
          <svg
            key={i}
            className={`cr-cintila${forca === 4 ? ' cr-cintila--astro' : ''}`}
            style={{ left: `${c.x}%`, top: `${((c.y / 140) * 100).toFixed(2)}%`, animationDelay: `${c.atraso}s` }}
            viewBox="-12 -12 24 24"
            focusable="false"
          >
            <circle r="11" fill={forca === 4 ? 'url(#cr-r-astro)' : 'url(#cr-r-cintila)'} />
            {forca === 4 ? (
              <path d={ESTRELA} fill="url(#cr-g-lendaria)" stroke="#1b1b1b" strokeWidth="1.2" strokeLinejoin="round" transform="scale(.8)" />
            ) : (
              <path d={ESTRELA} fill={forca === 3 ? '#FFF3C2' : '#FFFFFF'} />
            )}
          </svg>
        ))}
    </div>
  );
});

/** O lampejo atrás da carta (só existe durante o PA; opacidade 0 em repouso). */
const Explosao = memo(function Explosao({ forca }: { forca: Forca }) {
  return (
    <div className="cr-explosao" aria-hidden="true">
      {forca >= 3 && (
        <div className="cr-raios-pa">
          <Raios forca={forca as 3 | 4} />
        </div>
      )}
      <div className="cr-flash" />
      <div className="cr-anel" />
      {forca >= 3 && <div className="cr-anel" />}
    </div>
  );
});

/**
 * A aura atrás da mão: luz que respira e, no copas e no zap, raios girando devagar. O zap ganha a coroa de
 * raios de luz: os 16 raios largos de ouro e creme e, por cima, 8 fachos finos girando ao contrário.
 */
const Aura = memo(function Aura({ forca }: { forca: Forca }) {
  return (
    <>
      <div className="cr-aura-in">
        {forca >= 3 && (
          <div className="cr-aura-raios">
            <Raios forca={forca as 3 | 4} />
          </div>
        )}
        {forca === 4 && (
          <div className="cr-aura-raios cr-aura-raios--contra">
            <Raios forca={4} finos />
          </div>
        )}
        <div className="cr-aura-luz" />
      </div>
      {forca === 4 && <div className="cr-onda" />}
    </>
  );
});

/**
 * A Carta de verdade com o efeito por cima e em volta. Escondida: só o verso (idêntico em todas).
 * As camadas da manilha ficam montadas também com a mão fechada, mas invisíveis (.cr-fechada):
 * abrir a mão não cria nada, só mostra. Montá-las na abertura custava de 100 a 250 ms de script
 * (CPU 4x mais lenta, React de desenvolvimento) bem no quadro do PA.
 */
const CartaRara = memo(function CartaRara({ carta, forca, aberta, largura }: { carta: string; forca: 0 | Forca; aberta: boolean; largura: number }) {
  const rara = aberta && forca !== 0 ? forca : null;
  return (
    <div className={`cr-salto${aberta ? '' : ' cr-fechada'}`}>
      {forca !== 0 && <Explosao forca={forca} />}
      <div className="cr-inclina">
        <div className={`cr-virar${aberta ? ' cr-virar--abre' : ''}`} key={aberta ? 'face' : 'verso'}>
          <Carta carta={aberta ? carta : 'virada'} onde="mao" manilha={rara !== null} largura={largura} rotulo={aberta ? undefined : 'Carta escondida'} />
        </div>
        {forca !== 0 && <Raridade forca={forca} />}
      </div>
    </div>
  );
});

/* ================================================================== O celular */

const MAOS: { nome: string; cartas: string[] }[] = [
  { nome: 'Pica-fumo', cartas: ['Kp', '5o', '7e'] },
  { nome: 'Espadilha', cartas: ['5e', 'Jc', '4o'] },
  { nome: 'Copas', cartas: ['6p', 'Ao', '5c'] },
  { nome: 'Zap', cartas: ['Qc', '5p', '3e'] },
  { nome: 'Sem manilha', cartas: ['6o', 'Je', '2c'] },
  { nome: 'Copas + Zap', cartas: ['5c', '7o', '5p'] },
];

interface Posicao {
  x: number;
  y: number;
  r: number;
  s: number;
}

/** Fechada: versos lado a lado, menores. Aberta: o leque sobreposto (o índice da esquerda sempre à vista). */
function posicoes(n: number, aberta: boolean, W: number, H: number, w: number, mira: number): Posicao[] {
  const meio = (n - 1) / 2;
  if (!aberta) {
    const passo = w * 0.78;
    return Array.from({ length: n }, (_, i) => ({ x: W / 2 + (i - meio) * passo, y: H - w * 1.1 + (i === meio ? 0 : 5), r: (i - meio) * 6, s: 0.86 }));
  }
  const passo = Math.round(w * 0.66);
  return Array.from({ length: n }, (_, i) => ({ x: W / 2 + (i - meio) * passo, y: H - w * 1.25 + (i === meio ? 0 : 5) - (i === mira ? 14 : 0), r: (i - meio) * 4, s: 1 }));
}

interface PropsDoCelular {
  cartas: readonly string[];
  pequeno: boolean;
  madeira: boolean;
  reduzidoRef: RefObject<boolean>;
}

function Celular({ cartas, pequeno, madeira, reduzidoRef }: PropsDoCelular) {
  const W = pequeno ? 320 : 360;
  const H = pequeno ? 600 : 720;
  const w = pequeno ? 84 : 104;
  const [aberta, setAberta] = useState(false);
  const [aberturas, setAberturas] = useState(0);
  const [mira, setMira] = useState(-1);
  const tela = useRef<HTMLDivElement>(null);
  const tremor = useRef<HTMLDivElement>(null);
  const escurece = useRef<HTMLDivElement>(null);
  const faiscas = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const auras = useRef<(HTMLDivElement | null)[]>([]);
  const dedo = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const quadro = useRef(0);
  const forcas = cartas.map(forcaDe);
  const pos = posicoes(cartas.length, aberta, W, H, w, mira);

  const aplicarDedo = () => {
    const d = dedo.current;
    if (d && !reduzidoRef.current) seguirDedo(slots.current, d.cx, d.cy, w);
  };

  // O PA: na primeira abertura da mão, o completo; nas seguintes, o curto.
  useLayoutEffect(() => {
    if (!aberta) return;
    const curto = aberturas > 1;
    const manilhas: { f: Forca; i: number }[] = [];
    forcas.forEach((f, i) => {
      if (f) manilhas.push({ f, i });
    });
    if (!manilhas.length) return;
    manilhas.sort((a, b) => a.f - b.f); // da mais fraca para a mais forte: o PA vai num crescendo
    const maior = manilhas[manilhas.length - 1]!.f;
    vibrar(curto ? NIVEIS[maior].vibraCurto : NIVEIS[maior].vibra);
    const pedidas = manilhas.map((m) => (curto ? NIVEIS[m.f].particulasCurto : NIVEIS[m.f].particulas));
    const soma = pedidas.reduce((a, b) => a + b, 0);
    const fator = soma > TETO_DE_FAISCAS ? TETO_DE_FAISCAS / soma : 1;
    const comuns = forcas.flatMap((f, i) => (f ? [] : [i]));
    const cancelar = manilhas.map((m, ordem) => {
      const slot = slots.current[m.i];
      if (!slot) return () => undefined;
      const vizinhos =
        m.f === maior
          ? comuns.flatMap((c) => {
              const el = slots.current[c]?.querySelector<HTMLElement>('.cr-salto');
              return el ? [{ el, lado: c < m.i ? -1 : 1 }] : [];
            })
          : [];
      return tocarPA({
        slot,
        aura: auras.current[m.i] ?? null,
        vizinhos,
        faiscas: faiscas.current,
        tremor: tremor.current,
        // Só a mais forte escurece a mesa: duas animações de opacidade no mesmo véu (copas + zap) tiravam a
        // segunda do compositor.
        escurece: m.f === maior ? escurece.current : null,
        forca: m.f,
        curto,
        reduzido: reduzidoRef.current,
        atraso: ordem * (curto ? 150 : 320),
        particulas: Math.floor(pedidas[ordem]! * fator),
        escala: w / 104,
      });
    });
    aplicarDedo();
    return () => cancelar.forEach((c) => c());
    // só a abertura dispara o PA (a mira e o resto não)
  }, [aberta, aberturas]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => cancelAnimationFrame(quadro.current), []);
  usePausarForaDaTela(tela);

  const miraEm = (x: number) => {
    const lay = posicoes(cartas.length, true, W, H, w, -1);
    let m = 0;
    let menor = Infinity;
    lay.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      if (d < menor) {
        menor = d;
        m = i;
      }
    });
    return m;
  };
  const xLocal = (clientX: number) => clientX - (tela.current?.getBoundingClientRect().left ?? 0);

  const abrir = (id: number, cx: number, cy: number) => {
    dedo.current = { id, cx, cy };
    setMira(miraEm(xLocal(cx)));
    setAberta(true);
    setAberturas((a) => a + 1);
  };
  const fechar = () => {
    if (!dedo.current) return;
    dedo.current = null;
    largarDedo(slots.current);
    setAberta(false);
    setMira(-1);
  };

  const aoApertar = (e: EventoDePonteiro<HTMLDivElement>) => {
    if (dedo.current) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura: tudo bem */
    }
    abrir(e.pointerId, e.clientX, e.clientY);
  };
  const aoMover = (e: EventoDePonteiro<HTMLDivElement>) => {
    const d = dedo.current;
    if (!d || d.id !== e.pointerId) return;
    d.cx = e.clientX;
    d.cy = e.clientY;
    setMira(miraEm(xLocal(e.clientX)));
    if (!quadro.current)
      quadro.current = requestAnimationFrame(() => {
        quadro.current = 0;
        aplicarDedo();
      });
  };
  const aoSoltar = (e: EventoDePonteiro<HTMLDivElement>) => {
    if (dedo.current?.id === e.pointerId) fechar();
  };
  // Teclado: segurar Espaço (ou Enter) também mostra.
  const aoTecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !dedo.current) {
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      abrir(-1, r.left + r.width / 2, r.top + r.height / 2);
    }
  };
  const aoSoltarTecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && dedo.current?.id === -1) fechar();
  };

  const transformar = (p: Posicao) => `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg) scale(${p.s})`;

  return (
    <div className="cr-palco-celular">
      <div
        ref={tela}
        className={`cr-celular tc tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}${aberta ? ' cr-aberta' : ''}`}
        style={{ width: W, height: H }}
      >
        <div ref={tremor} className="cr-tremor">
          <div className="cr-jogador" style={{ left: W / 2, top: 26 }}>
            <span className="cr-mao-pequena">
              {[0, 1, 2].map((i) => (
                <Carta key={i} carta="virada" largura={28} rotulo={null} />
              ))}
            </span>
            <span className="cr-nome">Bia</span>
          </div>
          <div className="cr-jogador cr-jogador--lado" style={{ left: 40, top: H * 0.3 }}>
            <span className="cr-nome">Caio</span>
          </div>
          <div className="cr-jogador cr-jogador--lado" style={{ left: W - 40, top: H * 0.3 }}>
            <span className="cr-nome">Duda</span>
          </div>
          <div className="cr-vira" style={{ left: W / 2, top: H * 0.3 }}>
            <Carta carta="4c" largura={pequeno ? 48 : 56} rotulo="Vira: 4 de copas" />
            <span>vira 4 · manilha 5</span>
          </div>

          <div ref={escurece} className="cr-escurece" />

          <div className="cr-leque">
            <div className="cr-fundo">
              {cartas.map((_, i) => {
                  const f = forcas[i]!;
                  if (!f) return null;
                  // Montada desde já (abrir só mostra); fechada, invisível.
                  return (
                    <div
                      key={i}
                      ref={(el) => {
                        auras.current[i] = el;
                      }}
                      className={`cr-aura cr-n${f}${aberta ? '' : ' cr-aura--fechada'}`}
                      style={{ '--w': `${w}px`, transform: transformar(pos[i]!) } as CSSProperties}
                    >
                      <Aura forca={f} />
                    </div>
                  );
                })}
            </div>
            {cartas.map((carta, i) => (
              <div
                key={i}
                ref={(el) => {
                  slots.current[i] = el;
                }}
                className={`cr-slot cr-n${forcas[i]}`}
                style={{ '--w': `${w}px`, '--z': i === mira ? 5 : i + 1, transform: transformar(pos[i]!) } as CSSProperties}
              >
                <CartaRara carta={carta} forca={forcas[i]!} aberta={aberta} largura={w} />
              </div>
            ))}
          </div>
          <div ref={faiscas} className="cr-faiscas" />
          <div className="cr-segure">
            <span>Segure para ver</span>
          </div>
        </div>
        <div
          className="cr-pega"
          style={{ height: pequeno ? 200 : 240 }}
          role="button"
          tabIndex={0}
          aria-label="Segure para ver suas cartas"
          onPointerDown={aoApertar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
          onPointerLeave={aoSoltar}
          onLostPointerCapture={aoSoltar}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={aoTecla}
          onKeyUp={aoSoltarTecla}
          onBlur={fechar}
        />
      </div>
      <p className="cr-estado" aria-live="polite">
        {aberturas === 0 ? 'Próxima abertura: PA completo.' : 'Próxima abertura: PA curto (já abriu nesta mão). "Nova mão" volta o completo.'}
      </p>
    </div>
  );
}

/* ================================================================== As 4 lado a lado */

const AS_QUATRO = ['5o', '5e', '5c', '5p'] as const;

function CartaDaFaixa({
  carta,
  aberta,
  token,
  particulas,
  largura,
  faiscas,
  tremor,
  reduzidoRef,
}: {
  carta: string;
  aberta: boolean;
  token: number;
  particulas: number;
  largura: number;
  faiscas: RefObject<HTMLDivElement | null>;
  tremor: RefObject<HTMLDivElement | null>;
  reduzidoRef: RefObject<boolean>;
}) {
  const forca = forcaDe(carta) as Forca;
  const slot = useRef<HTMLDivElement>(null);
  const aura = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = slot.current;
    if (!el || !aberta) return;
    if (token === 0) {
      // Primeira vista: já no estado contínuo, sem PA.
      el.dataset.viva = '';
      return () => {
        delete el.dataset.viva;
      };
    }
    return tocarPA({
      slot: el,
      aura: aura.current,
      vizinhos: [],
      faiscas: faiscas.current,
      tremor: tremor.current,
      escurece: null,
      forca,
      curto: false,
      reduzido: reduzidoRef.current,
      atraso: 0,
      particulas,
      escala: largura / 104,
    });
  }, [aberta, token]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = NIVEIS[forca];
  return (
    <div className="cr-f4-item">
      <div className="cr-f4-carta" style={{ '--w': `${largura}px` } as CSSProperties}>
        <div ref={aura} className={`cr-aura cr-aura--fixa cr-n${forca}${aberta ? '' : ' cr-aura--fechada'}`}>
          <Aura forca={forca} />
        </div>
        <div ref={slot} className={`cr-slot cr-slot--fixo cr-n${forca}`}>
          <CartaRara carta={carta} forca={forca} aberta={aberta} largura={largura} />
        </div>
      </div>
      <span className="cr-f4-nome">
        <b>{n.apelido}</b>
        <span>{n.metal}</span>
      </span>
    </div>
  );
}

function QuatroLadoALado({ madeira, reduzidoRef }: { madeira: boolean; reduzidoRef: RefObject<boolean> }) {
  const largura = typeof window !== 'undefined' && window.innerWidth < 620 ? 74 : 104;
  const [abertas, setAbertas] = useState([true, true, true, true]);
  const [tokens, setTokens] = useState([0, 0, 0, 0]);
  const [particulas, setParticulas] = useState(AS_QUATRO.map((c) => NIVEIS[forcaDe(c) as Forca].particulas));
  const [revelando, setRevelando] = useState(false);
  const relogios = useRef<number[]>([]);
  const faixa = useRef<HTMLDivElement>(null);
  const faiscas = useRef<HTMLDivElement>(null);

  useEffect(() => () => relogios.current.forEach((r) => window.clearTimeout(r)), []);
  usePausarForaDaTela(faixa);

  const revelar = () => {
    relogios.current.forEach((r) => window.clearTimeout(r));
    relogios.current = [];
    const em = (ms: number, fazer: () => void) => relogios.current.push(window.setTimeout(fazer, ms));
    const abrir = (quais: number[], parts: number[]) => {
      setParticulas(parts);
      setAbertas((a) => a.map((v, i) => (quais.includes(i) ? true : v)));
      setTokens((t) => t.map((v, i) => (quais.includes(i) ? v + 1 : v)));
    };
    const cheias = AS_QUATRO.map((c) => NIVEIS[forcaDe(c) as Forca].particulas);
    setRevelando(true);
    setAbertas([false, false, false, false]);
    // Uma por vez, da pica-fumo ao zap…
    let t = 350;
    AS_QUATRO.forEach((c, i) => {
      const n = NIVEIS[forcaDe(c) as Forca];
      em(t, () => {
        vibrar(n.vibra);
        abrir([i], cheias);
      });
      t += n.dur + 300 + i * 60;
    });
    // …e depois as quatro juntas (as faíscas dividem o teto de 30: 4 + 6 + 8 + 12).
    t += 500;
    em(t, () => setAbertas([false, false, false, false]));
    t += 450;
    em(t, () => {
      vibrar(NIVEIS[4].vibra);
      abrir([0, 1, 2, 3], [4, 6, 8, 12]);
    });
    em(t + NIVEIS[4].dur + 100, () => setRevelando(false));
  };

  const aoMover = (e: EventoDePonteiro<HTMLDivElement>) => {
    if (reduzidoRef.current || !faixa.current) return;
    seguirDedo(Array.from(faixa.current.querySelectorAll<HTMLElement>('.cr-slot')), e.clientX, e.clientY, largura);
  };
  const aoSair = () => {
    if (faixa.current) largarDedo(Array.from(faixa.current.querySelectorAll<HTMLElement>('.cr-slot')));
  };

  return (
    <section className="cr-secao">
      <div className="cr-secao-topo">
        <h2>As 4 lado a lado</h2>
        <button type="button" className="cr-botao cr-botao--forte" onClick={revelar} disabled={revelando}>
          {revelando ? 'Revelando…' : 'Revelar as 4'}
        </button>
        <span className="cr-dica">Uma por vez, da pior à melhor, e depois juntas. Passe o mouse (ou o dedo) por cima: o reflexo segue.</span>
      </div>
      <div ref={faixa} className={`cr-f4 tc tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}`} onPointerMove={aoMover} onPointerLeave={aoSair}>
        {AS_QUATRO.map((c, i) => (
          <CartaDaFaixa key={c} carta={c} aberta={abertas[i]!} token={tokens[i]!} particulas={particulas[i]!} largura={largura} faiscas={faiscas} tremor={faixa} reduzidoRef={reduzidoRef} />
        ))}
        <div ref={faiscas} className="cr-faiscas" />
      </div>
    </section>
  );
}

/* ================================================================== A página */

/**
 * Só da página do protótipo (no jogo há uma mão só): os laços calmos do que saiu da tela param. Sem isto,
 * no celular, as 4 manilhas da faixa (prisma, cintilas, raios) seguiam animando fora da vista e pesavam no
 * thread principal enquanto se testava a mão.
 */
function usePausarForaDaTela(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) delete el.dataset.fora;
      else el.dataset.fora = '';
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

function usePrefereMenosMovimento(): boolean {
  const consulta = '(prefers-reduced-motion: reduce)';
  const [prefere, setPrefere] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(consulta).matches);
  useEffect(() => {
    const mq = matchMedia(consulta);
    const mudou = () => setPrefere(mq.matches);
    mq.addEventListener('change', mudou);
    return () => mq.removeEventListener('change', mudou);
  }, []);
  return prefere;
}

const LINHAS: { forca: Forca; texto: string }[] = [
  { forca: 1, texto: 'Pulinho curto para fora do leque, um anel e 6 faíscas de bronze. Fica com moldura de um fio e 1 brilho; depois, um reflexo passa a cada 4,6 s.' },
  { forca: 2, texto: 'Salta girando, as vizinhas abrem espaço, 12 cintilas de prata. Moldura de dois fios com tachas e 2 brilhos; depois, cintilas piscam nas bordas.' },
  { forca: 3, texto: 'Salto alto, a mesa escurece, raios de rótulo antigo explodem atrás, dois anéis e 20 faíscas de ouro. Aro por fora, cantoneiras e 3 brilhos; depois, raios girando atrás da mão e a moldura pulsando.' },
  {
    forca: 4,
    texto:
      'Treme, dispara e paira no alto enquanto um reflexo de prisma varre a carta; desce batendo: a mesa treme, corre uma onda e a coroa de raios estoura atrás. 30 estrelas douradas, no alto e na batida. Moldura de ouro vivo com fio de prisma, cantoneiras de ponta de lança, diamantes no alto e embaixo e 4 brilhos; depois, o prisma passando, a coroa de raios girando nos dois sentidos e 6 estrelas cintilando em volta.',
  },
];

function Pagina() {
  const [mao, setMao] = useState(3);
  const [idDaMao, setIdDaMao] = useState(0);
  const [madeira, setMadeira] = useState(false);
  const [simulado, setSimulado] = useState(false);
  const [pequeno, setPequeno] = useState(false);
  const sistema = usePrefereMenosMovimento();
  const reduzido = simulado || sistema;
  const reduzidoRef = useRef(reduzido);
  reduzidoRef.current = reduzido;

  const escolher = (i: number) => {
    setMao(i);
    setIdDaMao((n) => n + 1);
  };

  return (
    <div className={`cr-pagina${reduzido ? ' cr-reduzido' : ''}`}>
      <DefsRaras />
      <header className="cr-topo">
        <h1>Manilhas · Carta rara</h1>
        <p>
          A sensação de tirar uma carta rara. Na primeira vez que a mão abre, a manilha <b>salta para fora do leque</b>, dá um lampejo e assenta com uma
          <b> moldura de metal que sobe de raridade</b>: bronze, prata, ouro e, no zap, a <b>lendária</b>: ouro vivo com diamantes, um reflexo de
          prisma que passa pela carta e uma coroa de raios de luz atrás. A coluna de brilhos sob o índice conta a força (1 a 4) sem cor e sem ler nada.
          Enquanto o dedo segura, o reflexo do metal acompanha o dedo. Sem som; no Android, vibra mais quanto melhor a carta.
        </p>
      </header>

      <div className="cr-grade">
        <Celular key={idDaMao} cartas={MAOS[mao]!.cartas} pequeno={pequeno} madeira={madeira} reduzidoRef={reduzidoRef} />

        <aside className="cr-painel">
          <h2>Mão</h2>
          <div className="cr-botoes" role="group" aria-label="Escolher a mão">
            {MAOS.map((m, i) => (
              <button key={m.nome} type="button" className="cr-botao" aria-pressed={i === mao} onClick={() => escolher(i)}>
                {m.nome}
              </button>
            ))}
            <button type="button" className="cr-botao cr-botao--forte" onClick={() => setIdDaMao((n) => n + 1)}>
              Nova mão
            </button>
          </div>
          <p className="cr-dica">Segure a mão (dedo ou mouse; no teclado, segure Espaço). Solte para esconder. Deslize para os lados: o reflexo e a inclinação seguem o dedo.</p>

          <h2>Chaves</h2>
          <div className="cr-chaves">
            <div className="cr-par" role="radiogroup" aria-label="Mesa">
              <span>Mesa:</span>
              <button type="button" className="cr-botao" role="radio" aria-checked={!madeira} onClick={() => setMadeira(false)}>
                Feltro
              </button>
              <button type="button" className="cr-botao" role="radio" aria-checked={madeira} onClick={() => setMadeira(true)}>
                Madeira
              </button>
            </div>
            <label className="cr-chave">
              <input type="checkbox" checked={simulado} onChange={(e) => setSimulado(e.target.checked)} />
              Simular movimento reduzido{sistema ? ' (o sistema já pede)' : ''}
            </label>
            <label className="cr-chave">
              <input type="checkbox" checked={pequeno} onChange={(e) => setPequeno(e.target.checked)} />
              Tela pequena (320 × 600, carta de 84 px)
            </label>
          </div>

          <h2>As 4, da pior à melhor</h2>
          <ol className="cr-linhas">
            {LINHAS.map((l) => {
              const n = NIVEIS[l.forca];
              return (
                <li key={l.forca}>
                  <b>
                    {n.apelido} · {n.metal}
                  </b>{' '}
                  <span className="cr-tempo">PA {(n.dur / 1000).toLocaleString('pt-BR')} s</span>
                  <span className="cr-forca" aria-label={`força ${l.forca}`}>
                    {'✦'.repeat(l.forca)}
                  </span>
                  <br />
                  {l.texto}
                </li>
              );
            })}
          </ol>
          <p className="cr-dica">
            Reabrir na mesma mão: PA curto (0,3 s a 0,6 s), com poucas faíscas. Duas manilhas: a mais fraca primeiro, a mais forte 0,32 s depois. Movimento reduzido:
            nada salta nem voa; ficam a moldura, os brilhos (1 a 4), a aura, os raios parados (copas e zap) e, no zap, os diamantes e o fio de prisma.
          </p>
        </aside>
      </div>

      <QuatroLadoALado madeira={madeira} reduzidoRef={reduzidoRef} />
    </div>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Pagina />
  </StrictMode>,
);
