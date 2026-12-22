/**
 * Naipe vivo, o movimento (o estilo padrão; decisão do dono de 21/12/2026). Cada manilha ganha vida
 * com o elemento do próprio naipe, e a intensidade sobe a cada degrau:
 *   pica-fumo ♦  o ouro reluz: pulinho, estrelinhas sobre os naipes, losangos de ouro saltando   0,6 s
 *   espadilha ♠  uma lâmina de luz parte a carta na diagonal, faíscas de metal, brilho de aço    0,85 s
 *   copas ♥      a carta bate como coração (tum-tum duas vezes), ondas vermelhas e calor         1,1 s
 *   zap ♣        explode: clarão, onda de choque, tremor, vizinhas arremessadas, fogo, brasas    1,4 s
 * Depois do PA, a manilha fica "viva" (laço calmo, em CSS; o fogo do zap em Web Animations)
 * enquanto o dedo segura. As camadas são as de NaipeVivo.tsx; os laços e o estado parado, de
 * naipe-vivo.css. Só `transform` e `opacity` animam.
 */
import { AFASTAMENTO, BRASAS, LINGUAS, planejarAfastamento } from '../../manilhas/naipeVivo';
import type { ForcaDaManilha, PassoDoPA } from '../../manilhas/roteiro';
import type { ContextoDoPA, EstiloDoPA } from './pa';
import type { Sessao } from './sessao';

/** A diagonal da carta (100 × 140): 54,46°. A lâmina e o brilho de aço correm por ela. */
const ANGULO = (Math.atan2(140, 100) * 180) / Math.PI;

const T = (x = 0, y = 0, r = 0, s = 1) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
const sortear = (a: number, b: number) => a + Math.random() * (b - a);

/** Tudo o que o PA de uma manilha usa. */
interface Cena {
  s: Sessao;
  /** Duração deste PA (ms). */
  d: number;
  curta: boolean;
  /** Largura da carta / 104: toda medida em px é multiplicada por ela. */
  e: number;
  ceu: HTMLElement;
  fundo: HTMLElement | null;
  tremor: HTMLElement | null;
  rajadas: readonly number[];
  W: number;
  H: number;
  /** Centro da carta em px da página (já com o afastamento) e meia largura/altura na tela. */
  x: number;
  y: number;
  hw: number;
  hh: number;
  /** O centro da carta no céu (onde nascem as partículas). */
  cx: number;
  cy: number;
  a: (el: Element | null, quadros: Keyframe[], opcoes?: KeyframeAnimationOptions) => void;
  q: (sel: string) => HTMLElement | null;
  qq: (sel: string) => HTMLElement[];
}

const estrelaDe = (carta: HTMLElement | null | undefined) => carta?.querySelector<HTMLElement>('.tc-nv-estrela') ?? null;

/** Só a pica-fumo não vem para a frente; as outras, no PA completo e com o leque, sim. */
function vemParaAFrente(contexto: ContextoDoPA, forca: ForcaDaManilha): boolean {
  return contexto.pa === 'completo' && AFASTAMENTO[forca].frente && contexto.leque !== undefined && contexto.cartas.every((c) => c !== null);
}

export const PA_DO_NAIPE_VIVO: EstiloDoPA = {
  preparar(contexto) {
    // A 1ª manilha já vem para a frente enquanto as cartas ainda estão de costas (os versos são
    // iguais: trocar a ordem agora não aparece).
    const primeira = contexto.plano[0];
    const vaga = primeira && contexto.vagas[primeira.indice];
    if (primeira && vaga && vemParaAFrente(contexto, primeira.forca)) contexto.sessao.elevar(vaga);
  },
  tocar,
};

function tocar(contexto: ContextoDoPA, passo: PassoDoPA): void {
  const { sessao: s, palco, leque } = contexto;
  const carta = contexto.cartas[passo.indice];
  const vaga = contexto.vagas[passo.indice];
  const estrela = estrelaDe(carta);
  if (!carta || !vaga || !estrela) return;
  s.aoCancelar(() => {
    delete estrela.dataset.fase;
  });
  if (contexto.reduzido) {
    estrela.dataset.fase = 'viva';
    return;
  }
  const forca = passo.forca;
  const d = passo.duracao;
  const curta = contexto.pa === 'curto';
  const escalaVaga = leque?.escala ?? 1;
  const W = carta.offsetWidth;
  const e = W / 104;
  const minhas: Animation[] = [];
  const re = estrela.getBoundingClientRect();
  const rc = palco.ceu.getBoundingClientRect();
  const c: Cena = {
    s,
    d,
    curta,
    e,
    ceu: palco.ceu,
    fundo: palco.fundo ?? null,
    tremor: palco.tremor ?? null,
    rajadas: passo.rajadas,
    W,
    H: W * 1.4,
    x: re.left + re.width / 2,
    y: re.top + re.height / 2,
    hw: (W * escalaVaga) / 2,
    hh: (W * 1.4 * escalaVaga) / 2,
    cx: 0,
    cy: 0,
    a: (el, quadros, opcoes = {}) => {
      const an = s.animar(el, quadros, { duration: d, fill: 'both', ...opcoes });
      if (an) minhas.push(an);
    },
    q: (sel) => estrela.querySelector<HTMLElement>(sel),
    qq: (sel) => Array.from(estrela.querySelectorAll<HTMLElement>(sel)),
  };

  estrela.dataset.fase = 'pa';
  if (vemParaAFrente(contexto, forca) && leque) {
    const dx = planejarAfastamento(forca, passo.indice, leque);
    s.elevar(vaga);
    c.x += dx[passo.indice]!;
    afastar(c, forca, contexto.cartas as HTMLElement[], dx, passo.indice, escalaVaga);
    s.depois(d * AFASTAMENTO[forca].volta, () => s.baixar(vaga));
  }
  c.cx = c.x - rc.left;
  c.cy = c.y - rc.top;

  if (forca === 1) paOuros(c);
  else if (forca === 2) paEspadas(c);
  else if (forca === 3) paCopas(c);
  else {
    paPaus(c);
    lacoDasLinguas(s, estrela);
  }

  s.depois(d, () => {
    estrela.dataset.fase = 'viva';
    minhas.forEach((an) => s.largar(an));
    if (forca === 4) lacoDasBrasas(s, estrela, e);
  });
}

/** As vizinhas abrem espaço, com o jeito de cada naipe: recuam (espadas), são empurradas a cada
 *  batida (copas) ou arremessadas pela explosão (paus). */
function afastar(c: Cena, forca: ForcaDaManilha, cartas: readonly HTMLElement[], plano: readonly number[], indice: number, escalaVaga: number): void {
  const v = AFASTAMENTO[forca].volta;
  const e = c.e;
  cartas.forEach((el, j) => {
    const dx = plano[j]! / escalaVaga;
    if (j === indice) {
      const sai = forca === 4 ? 0.06 : forca === 3 ? 0.07 : 0.1;
      c.a(el, [
        { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
        { offset: sai, transform: T(dx) },
        { offset: v, transform: T(dx), easing: 'cubic-bezier(.5,0,.3,1)' },
        { offset: 1, transform: T() },
      ]);
      return;
    }
    const lado = j > indice ? 1 : -1;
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
function paOuros(c: Cena): void {
  const k = c.curta ? 0.55 : 1;
  const e = c.e;
  c.a(c.q('.tc-nv-pulo'), [
    { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.25, transform: T(0, -12 * k * e, -2.5 * k, 1 + 0.08 * k), easing: 'cubic-bezier(.5,0,.6,1)' },
    { offset: 0.55, transform: T(0, 1.5 * e, 0.8 * k, 0.985), easing: 'ease-out' },
    { offset: 0.8, transform: T(0, -1.5 * k * e, 0, 1.006) },
    { offset: 1, transform: T() },
  ]);
  c.a(c.q('.tc-nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.7)', easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.22, opacity: 1, transform: 'scale(1.14)' },
    { offset: 1, opacity: 0.3, transform: 'scale(1)' },
  ]);
  c.a(c.q('.tc-nv-tinge'), [{ opacity: 0 }, { offset: 0.15, opacity: 1 }, { opacity: 0.9 }]);
  c.a(c.q('.tc-nv-luz'), [{ opacity: 1 }, { opacity: 1 }]);
  c.qq('.tc-nv-brilho').forEach((b, i) => {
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
  const n = c.rajadas[0] ?? 0;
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
    c.s.particula(c.ceu, 'tc-nv-p--losango', x, y, t, t * 1.2, quadros, dur, i * 16 * k);
  }
}

/* ---------------------------------------------------------------- ESPADAS: a lâmina corta */
function paEspadas(c: Cena): void {
  const e = c.e;
  if (c.curta) {
    c.a(c.q('.tc-nv-pulo'), [
      { offset: 0, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { offset: 0.18, transform: T(0, -5 * e, -2, 1.05), easing: 'linear' },
      { offset: 0.3, transform: T(-2 * e, -5 * e, -1, 1.05) },
      { offset: 0.38, transform: T(2 * e, -5 * e, -1, 1.05) },
      { offset: 0.46, transform: T(0, -5 * e, -1, 1.05), easing: 'cubic-bezier(.4,0,.2,1)' },
      { offset: 1, transform: T() },
    ]);
  } else {
    c.a(c.q('.tc-nv-pulo'), [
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
  c.a(c.q('.tc-nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.85)', easing: 'cubic-bezier(.2,.9,.3,1)' },
    { offset: 0.2, opacity: 1, transform: 'scale(1.08)' },
    { offset: 1, opacity: 0.6, transform: 'scale(1)' },
  ]);
  for (const sel of ['.tc-nv-luz', '.tc-nv-aco-aro']) c.a(c.q(sel), [{ opacity: 0 }, { offset: 0.12, opacity: 1 }, { opacity: 1 }]);

  // A lâmina: cresce do canto de cima à direita até o de baixo à esquerda (acelerando) e afina.
  c.a(c.q('.tc-nv-lamina'), [
    { offset: 0, opacity: 0 },
    { offset: 0.069, opacity: 0 },
    { offset: 0.07, opacity: 1 },
    { offset: 0.42, opacity: 1 },
    { offset: 0.62, opacity: 0 },
    { offset: 1, opacity: 0 },
  ]);
  c.a(c.q('.tc-nv-lamina-fio'), [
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
    c.a(c.q('.tc-mn-virar'), troca(1, 0));
    c.a(c.q('.tc-nv-metades'), troca(0, 1));
    const separa = (x: number, y: number): Keyframe[] => [
      { offset: 0, transform: T() },
      { offset: 0.2, transform: T(), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { offset: 0.26, transform: T(x, y) },
      { offset: 0.33, transform: T(x, y), easing: 'cubic-bezier(.6,0,.4,1)' },
      { offset: 0.47, transform: T() },
      { offset: 1, transform: T() },
    ];
    c.a(c.q('.tc-nv-metade--a'), separa(ax, ay));
    c.a(c.q('.tc-nv-metade--b'), separa(-ax, -ay));
  }

  // O brilho de aço percorre a face e a borda, depois a ponta da lâmina reluz.
  const ida = `rotate(${-ANGULO}deg) translateY(${(-120 * e).toFixed(1)}px)`;
  const vinda = `rotate(${-ANGULO}deg) translateY(${(120 * e).toFixed(1)}px)`;
  for (const sel of ['.tc-nv-aco-faixa', '.tc-nv-aco-aro-faixa']) {
    c.a(c.q(sel), [
      { offset: 0, transform: ida },
      { offset: 0.36, transform: ida, easing: 'cubic-bezier(.45,0,.35,1)' },
      { offset: 0.82, transform: vinda },
      { offset: 1, transform: vinda },
    ]);
  }
  c.a(c.q('.tc-nv-glint'), [{ opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.tc-nv-glint-estrela'), [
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
    { x: c.cx + c.hw * escala, y: c.cy - sobeCarta - c.hh * escala, ang: rumo, n: c.rajadas[0] ?? 0, quando: 0.07 },
    { x: c.cx - c.hw * escala, y: c.cy - sobeCarta + c.hh * escala, ang: rumo + Math.PI, n: c.rajadas[1] ?? 0, quando: 0.2 },
  ];
  for (const ponta of pontas) {
    for (let i = 0; i < ponta.n; i++) {
      const ang = ponta.ang + sortear(-0.9, 0.9);
      const dist = sortear(40, 90) * e;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist;
      const graus = (ang * 180) / Math.PI;
      c.s.particula(
        c.ceu,
        'tc-nv-p--risco',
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
function paCopas(c: Cena): void {
  const e = c.e;
  const sobe = 'cubic-bezier(.3,0,.5,1)';
  const desce = 'cubic-bezier(.4,0,.6,1)';
  if (c.curta) {
    c.a(c.q('.tc-nv-pulo'), [
      { offset: 0, transform: T(), easing: sobe },
      { offset: 0.14, transform: T(0, -6 * e, 0, 1.08), easing: desce },
      { offset: 0.34, transform: T(0, -6 * e, 0, 1.03), easing: sobe },
      { offset: 0.48, transform: T(0, -6 * e, 0, 1.06), easing: desce },
      { offset: 0.75, transform: T(0, -1 * e, 0, 1) },
      { offset: 1, transform: T() },
    ]);
  } else {
    c.a(c.q('.tc-nv-pulo'), [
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
    c.q('.tc-nv-aura'),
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
  c.a(c.q('.tc-nv-tinge'), [{ opacity: 0 }, { offset: 0.07, opacity: 1 }, { opacity: 1 }]);
  c.a(
    c.q('.tc-nv-calor'),
    c.curta
      ? [{ opacity: 0 }, { offset: 0.14, opacity: 1 }, { opacity: 0.35 }]
      : [{ opacity: 0 }, { offset: 0.07, opacity: 1 }, { offset: 0.32, opacity: 0.9 }, { offset: 0.5, opacity: 0.35 }, { offset: 0.58, opacity: 0.85 }, { offset: 0.82, opacity: 0.4 }, { opacity: 0.35 }],
  );
  c.a(c.q('.tc-nv-ondas'), [{ opacity: 1 }, { opacity: 1 }]);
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
  c.qq('.tc-nv-onda').forEach((el, i) => {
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
  const quando = c.curta ? [0.12] : [0.05, 0.56];
  quando.forEach((em, r) => {
    const n = c.rajadas[r] ?? 0;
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
        c.ceu,
        'tc-nv-p--coracao',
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
        em * c.d + i * 12,
      );
    }
  });
}

/* ---------------------------------------------------------------- PAUS: o zap explode */
function paPaus(c: Cena): void {
  const e = c.e;
  if (c.curta) {
    c.a(c.q('.tc-nv-pulo'), [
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
    c.a(c.q('.tc-nv-pulo'), [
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
  c.a(c.q('.tc-nv-aura'), [
    { offset: 0, opacity: 0, transform: 'scale(.6)', easing: 'cubic-bezier(.1,.9,.3,1)' },
    { offset: c.curta ? 0.1 : 0.06, opacity: 1, transform: `scale(${c.curta ? 1.12 : 1.25})` },
    { offset: 0.35, opacity: 0.95, transform: 'scale(1.08)' },
    { offset: 1, opacity: 0.75, transform: 'scale(1)' },
  ]);
  c.a(
    c.q('.tc-nv-choque'),
    [
      { offset: 0, transform: 'scale(.35)', opacity: 0, easing: 'cubic-bezier(.1,.7,.3,1)' },
      { offset: 0.03, transform: 'scale(.45)', opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
      { offset: 1, transform: `scale(${c.curta ? 2 : 2.8})`, opacity: 0 },
    ],
    { duration: c.curta ? 320 : 500 },
  );
  c.a(
    c.q('.tc-nv-fogo'),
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
  c.a(c.q('.tc-nv-tinge'), [{ opacity: 0 }, { offset: 0.05, opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.tc-nv-calor'), [{ opacity: 0 }, { offset: 0.06, opacity: 1 }, { opacity: 0.7 }]);
  c.a(c.q('.tc-nv-luz'), [{ opacity: 1 }, { opacity: 1 }]);
  c.a(c.q('.tc-nv-incandescente'), [{ offset: 0, opacity: 0 }, { offset: 0.04, opacity: 1 }, { offset: 0.32, opacity: 0 }, { offset: 1, opacity: 0 }]);
  c.a(c.q('.tc-nv-brasas'), [{ opacity: 0 }, { offset: 0.5, opacity: 0 }, { opacity: 1 }]);

  // O clarão acende a mesa (uma vez só) e a tela treme.
  const clarao = c.fundo?.querySelector<HTMLElement>('.tc-nv-clarao');
  if (c.fundo && clarao) {
    const rf = c.fundo.getBoundingClientRect();
    clarao.style.left = `${(c.x - rf.left).toFixed(1)}px`;
    clarao.style.top = `${(c.y - rf.top - 14 * e).toFixed(1)}px`;
    c.s.aoCancelar(() => {
      clarao.style.removeProperty('left');
      clarao.style.removeProperty('top');
    });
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
  if (c.tremor) {
    const m = (c.curta ? 2 : 4) * e;
    const passos = c.curta
      ? [[0, 0], [-m, m * 0.5], [m, -m * 0.5], [0, 0]]
      : [[0, 0], [-m, m * 0.5], [m, -m * 0.5], [-m * 0.75, -m * 0.25], [m * 0.75, m * 0.25], [-m * 0.5, m * 0.25], [m * 0.25, -m * 0.25], [0, 0]];
    // Criado na hora (50 ms depois), e não já com `delay`: no Chrome, cancelar uma animação da mesa
    // ainda na espera deixava a mão fechada, dentro dela, desenhada uns pixels diferente.
    const tremor = c.tremor;
    c.s.depois(50, () =>
      c.a(
        tremor,
        passos.map(([x, y], i) => ({ offset: i / (passos.length - 1), transform: `translate(${x!.toFixed(1)}px, ${y!.toFixed(1)}px)` })),
        { duration: c.curta ? 160 : 340 },
      ),
    );
  }

  // Brasas voando para fora, com a subida do ar quente. Todas de uma vez no DOM (cada uma com o seu atraso).
  const n = c.rajadas[0] ?? 0;
  const cores = ['tc-nv-p--brasa', 'tc-nv-p--brasa', 'tc-nv-p--branca', 'tc-nv-p--rubra'];
  for (let i = 0; i < n; i++) {
    const ang = sortear(0, Math.PI * 2);
    const ox = c.cx + Math.cos(ang) * c.hw * 0.9;
    const oy = c.cy - 14 * e + Math.sin(ang) * c.hh * 0.9;
    const dist = sortear(50, 140) * e * (c.curta ? 0.7 : 1);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - sortear(20, 60) * e;
    const t = sortear(4, 8.5) * e;
    c.s.particula(
      c.ceu,
      cores[i % cores.length]!,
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
 * thread principal (~95 por segundo); em Web Animations, que não dispara eventos de volta, ficam
 * inteiros no compositor. Vivem na sessão: soltar o dedo cancela tudo. No movimento reduzido não são
 * criados (o fogo e as brasas ficam parados pelo CSS).
 */
function lacoDasLinguas(s: Sessao, estrela: HTMLElement): void {
  estrela.querySelectorAll<HTMLElement>('.tc-nv-lingua').forEach((el, i) => {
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
  estrela.querySelectorAll<HTMLElement>('.tc-nv-brasa').forEach((el, i) => {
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
