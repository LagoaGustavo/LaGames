/**
 * A mesa na página, fora do React: 72 peças em SVG são desenhadas uma vez, e cada jogada mexe só nas que mudaram.
 * Quem joga nunca espera uma animação: a peça que sai já não conta, e as outras respondem.
 */
import { DESENHOS } from '../desenhos';
import { focoPerdido, livrePerto, pelaSeta } from '../foco';
import { livre, type Formacao, type Resta } from '../motor/geometria';
import { nomeDaPeca } from '../textos';
import { antesNaTela, encaixar, quemPrende, type Encaixe } from '../toque';
import type { ControleDoEspaco } from './Espaco';
import { mioloDaPeca, RAIOS } from './peca';
import { TEMPOS } from './tempos';

/** O que a mesa mostra. */
export interface Vista {
  faces: readonly number[];
  resta: Resta;
  /** Os lugares das peças guardadas, na ordem em que entraram. */
  espaco: readonly number[];
  /** Os lugares para pegar. */
  dica: readonly number[] | null;
}

/**
 * Como a mudança aparece. `jogada`: as peças voam entre a mesa e o espaço. `onda`: o Embaralhar. `seca`: a mesa
 * inteira troca de uma vez. `montar`: a mesa que acabou de chegar cai no lugar, peça por peça.
 */
export type Jeito = 'jogada' | 'onda' | 'seca' | 'montar';

/** O que já está na tela, de cada peça. */
interface Pintada {
  tem: boolean;
  face: number;
  presa: boolean;
  dica: boolean;
  foco: boolean;
}

const LEVANTADA = 'translate(-2px,-6px)';
/** Na montagem: quanto leva cada peça para cair (ms), e em que parte da queda ela já se vê inteira. */
const QUEDA = 230;
const A_VISTA = 0.4;

export class MesaNaTela {
  encaixe: Encaixe;
  private readonly pecas: HTMLButtonElement[];
  private readonly pintadas: Partial<Pintada>[];
  private vista: Vista | null = null;
  /** A peça que recebe o Tab. */
  private foco = -1;
  /** De baixo para cima e, em cada camada, na ordem de leitura. */
  private readonly ordem: readonly number[];
  /** As que estão no ar, indo ou voltando. */
  private readonly voando = new Map<number, Animation>();
  /** De cada par que ainda voa, os raios dele. A chave é a que estava guardada. */
  private readonly golpes = new Map<number, HTMLElement>();
  /** Na onda: as que ainda mostram o desenho antigo, e as animações dela. */
  private readonly porVirar = new Set<number>();
  private readonly onda = new Set<Animation>();
  /** Na montagem: as que ainda não assentaram. */
  private readonly caindo = new Map<number, Animation>();

  constructor(
    private readonly raiz: HTMLElement,
    private readonly f: Formacao,
    private readonly espaco: () => ControleDoEspaco | null,
  ) {
    this.pintadas = f.pos.map(() => ({}));
    this.pecas = f.pos.map((_, i) => {
      const peca = document.createElement('button');
      peca.type = 'button';
      peca.className = `mj-peca mj-andar${f.pos[i].z}`;
      peca.tabIndex = -1;
      peca.dataset.i = String(i);
      return peca;
    });
    // É também a ordem do leitor de tela.
    this.ordem = [...f.pos.keys()].sort((a, b) => antesNaTela(f, a, b));
    this.ordem.forEach((i, k) => {
      this.pecas[i].style.zIndex = String(k + 1);
    });
    this.encaixe = encaixar(f, { w: 0, h: 0 });
    this.medir();
    raiz.replaceChildren(...this.ordem.map((i) => this.pecas[i]));
  }

  desmontar(): void {
    for (const a of this.raiz.getAnimations({ subtree: true })) a.cancel();
    this.raiz.replaceChildren();
  }

  /** Encaixa a formação na área. Coberta por outra tela a área é zero, e fica como estava. */
  medir(): void {
    const area = { w: this.raiz.clientWidth, h: this.raiz.clientHeight };
    if (!area.w || !area.h) return;
    this.encaixe = encaixar(this.f, area);
    this.raiz.style.setProperty('--w', `${this.encaixe.w}px`);
    this.raiz.style.setProperty('--h', `${this.encaixe.h}px`);
    this.pecas.forEach((peca, i) => {
      peca.style.left = `${this.encaixe.caixas[i].x}px`;
      peca.style.top = `${this.encaixe.caixas[i].y}px`;
    });
  }

  /* ---------------------------------------------------------------- Pintar */

  mostrar(nova: Vista, jeito: Jeito, calmo: boolean): void {
    this.terminarOnda();
    this.terminarMontagem();
    const antes = this.vista;
    this.vista = nova;
    const mudaram = (tem: 0 | 1) => (antes ? this.f.pos.flatMap((_, i) => (antes.resta[i] !== nova.resta[i] && nova.resta[i] === tem ? [i] : [])) : []);
    const sairam = mudaram(0);
    const voltaram = mudaram(1);
    const noFoco = document.activeElement;
    const tinhaFoco = this.pecas.some((peca) => peca === noFoco);
    const voa = antes !== null && jeito !== 'seca';
    if (!voa) for (const i of [...this.voando.keys()]) this.pousar(i);

    // Quem pediu a dica pelo teclado chega à mesa por uma das dela.
    if (nova.dica?.length && nova.dica !== antes?.dica) this.foco = nova.dica[0];
    // A que voltou do espaço pelo teclado leva o foco com ela.
    const recolhe = voltaram.length === 1 && focoPerdido(noFoco);
    if (recolhe) this.foco = voltaram[0];
    if (this.foco < 0 || !livre(this.f, nova.resta, this.foco)) this.foco = livrePerto(this.f, this.encaixe, nova.resta, this.foco);
    if (jeito === 'onda' && !calmo) this.pintadas.forEach((p, i) => p.face !== undefined && nova.resta[i] && this.porVirar.add(i));

    const voltas = voa ? voltaram.map((i) => [i, this.deOnde(i, antes, nova)] as const) : [];
    if (voa) {
      for (const i of sairam) this.sair(i, antes, nova, calmo);
      // Desfeito o par, a que estava guardada já está de volta no espaço.
      for (const j of nova.espaco) if (!antes.espaco.includes(j) && !sairam.includes(j)) this.pousar(j);
    }
    for (let i = 0; i < this.f.n; i++) this.pintar(i);
    for (const [i, de] of voltas) this.voltar(i, de, calmo);
    if (this.porVirar.size) this.virarEmOnda(voltaram);
    if ((tinhaFoco || recolhe) && this.pecas[this.foco] !== noFoco) this.focar();
  }

  private pintar(i: number): void {
    const { faces, resta, espaco, dica } = this.vista!;
    const peca = this.pecas[i];
    const p = this.pintadas[i];
    const tem = resta[i] === 1;
    // A guardada também se desenha: é daqui que ela voa para o par, ou de volta.
    const face = this.porVirar.has(i) ? p.face! : faces[i];
    const trocou = p.face !== face && (tem || espaco.includes(i));
    if (trocou) {
      peca.innerHTML = mioloDaPeca(face);
      p.face = face;
    }
    if (p.tem !== tem) {
      if (tem) {
        this.pousar(i);
        peca.hidden = false;
      } else if (!this.voando.has(i)) peca.hidden = true;
      p.tem = tem;
    }
    if (!tem) {
      // O nome dela, com o desenho novo, é dito quando voltar.
      if (trocou) p.presa = undefined;
      return;
    }
    const nova: Pintada = {
      tem,
      face,
      presa: !livre(this.f, resta, i),
      dica: dica?.includes(i) ?? false,
      foco: this.foco === i,
    };
    if (p.presa !== nova.presa) peca.classList.toggle('mj-presa', nova.presa);
    if (p.dica !== nova.dica) peca.classList.toggle('mj-dica', nova.dica);
    if (p.foco !== nova.foco) peca.tabIndex = nova.foco ? 0 : -1;
    if (trocou || p.presa !== nova.presa || p.dica !== nova.dica) {
      peca.ariaLabel = nomeDaPeca(DESENHOS[nova.face].nome, !nova.presa, this.f.pos[i], nova.dica);
    }
    this.pintadas[i] = nova;
  }

  private corpo(i: number): Element {
    return this.pecas[i].firstElementChild!;
  }

  /* ---------------------------------------------------------------- Entre a mesa e o espaço */

  /** O movimento que põe a peça i no lugar k do espaço. */
  private ateOEspaco(i: number, k: number): string {
    const vaga = this.espaco()?.caixa(k);
    if (!vaga) return 'none';
    const raiz = this.raiz.getBoundingClientRect();
    const { caixas, w, h } = this.encaixe;
    const x = vaga.x + vaga.width / 2 - raiz.x - caixas[i].x - w / 2;
    const y = vaga.y + vaga.height / 2 - raiz.y - caixas[i].y - h / 2;
    return `translate(${x}px,${y}px) scale(${vaga.width / w})`;
  }

  /** De onde parte a peça que volta: do meio do voo, do lugar dela no espaço ou, no par desfeito, do lugar da igual. */
  private deOnde(i: number, antes: Vista, nova: Vista): string | null {
    if (this.voando.has(i)) return this.aVista(i);
    const seu = antes.espaco.indexOf(i);
    const daIgual = nova.espaco.findIndex((j) => !antes.espaco.includes(j) && nova.faces[j] === nova.faces[i]);
    const k = seu >= 0 ? seu : daIgual;
    return k >= 0 ? this.ateOEspaco(i, k) : null;
  }

  /** Onde a peça aparece agora, no meio de um movimento. */
  private aVista(i: number): string {
    return getComputedStyle(this.corpo(i)).transform;
  }

  /** A peça já saiu da mesa: voa para o lugar dela ou, se há uma igual guardada, para o par. */
  private sair(i: number, antes: Vista, nova: Vista, calmo: boolean): void {
    this.pecas[i].tabIndex = -1;
    this.pintadas[i].foco = false;
    const k = nova.espaco.indexOf(i);
    const igual = k < 0 ? antes.espaco.find((j) => !nova.espaco.includes(j) && !nova.resta[j] && antes.faces[j] === antes.faces[i]) : undefined;
    if (k >= 0) this.espaco()?.pousar(i, calmo ? TEMPOS.calmo : TEMPOS.voo);
    if (igual !== undefined) this.formarPar(i, igual, antes.espaco.indexOf(igual), calmo);
    else if (calmo || k < 0) this.esmaecer(i, 'none');
    else {
      const voo = [{ transform: this.aVista(i) }, { transform: this.ateOEspaco(i, k) }];
      this.voar(i, voo, { duration: TEMPOS.voo, easing: 'cubic-bezier(.25,.6,.35,1)' }, 901);
    }
  }

  private esmaecer(i: number, onde: string): void {
    this.voar(i, [{ transform: onde, opacity: 1 }, { transform: onde, opacity: 0 }], { duration: TEMPOS.calmo }, 900);
  }

  /** A peça i chega ao lado da igual, que está no lugar k; as duas se batem e somem. */
  private formarPar(i: number, igual: number, k: number, calmo: boolean): void {
    const la = this.ateOEspaco(igual, k);
    if (calmo) {
      this.esmaecer(i, 'none');
      this.esmaecer(igual, la);
      return;
    }
    this.espaco()?.escorregarDepois(TEMPOS.batida + 30);
    // A igual pode ainda estar a caminho.
    const daIgual = this.voando.has(igual) ? this.aVista(igual) : la;
    const { w, h } = this.encaixe;
    const batida = TEMPOS.batida / TEMPOS.par;
    const cola = 'cubic-bezier(.6,0,1,1)';
    const bate = (onde: string, some: boolean): Keyframe[] => [
      { transform: `${onde} scale(.88)`, opacity: 1, offset: batida, easing: 'cubic-bezier(.2,.8,.4,1)' },
      { transform: `${onde} scale(1.04)`, opacity: some ? 0 : 1, offset: batida + 0.2 },
      { transform: `${onde} scale(1)`, opacity: 0 },
    ];
    const ca = this.ateOEspaco(i, k);
    const ladoALado = batida - 0.13;
    this.voar(igual, [{ transform: daIgual }, { transform: la, offset: ladoALado - 0.1 }, { transform: `${la} translate(${-w * 0.2}px,0) rotate(-5deg) scale(1.08)`, offset: ladoALado, easing: cola }, ...bate(la, true)], { duration: TEMPOS.par }, 900);
    this.voar(
      i,
      [
        { transform: this.aVista(i), easing: 'cubic-bezier(.25,.6,.4,1)' },
        { transform: `${ca} translate(${w * 0.62}px,${-h * 0.03}px) rotate(5deg) scale(1.12)`, opacity: 1, offset: ladoALado, easing: cola },
        ...bate(ca, false),
      ],
      { duration: TEMPOS.par },
      901,
    );
    this.golpear(igual, la);
  }

  /** O golpe do carimbo, onde a peça i está. Some com o voo dela: par desfeito não bate. */
  private golpear(i: number, onde: string): void {
    const { caixas, w, h } = this.encaixe;
    const golpe = document.createElement('i');
    golpe.className = 'mj-golpe';
    golpe.innerHTML = RAIOS;
    golpe.style.left = `${caixas[i].x + w / 2}px`;
    golpe.style.top = `${caixas[i].y + h / 2}px`;
    this.raiz.append(golpe);
    this.golpes.set(i, golpe);
    golpe.animate(
      [
        { transform: `${onde} scale(.86)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: `${onde} scale(1.3)`, opacity: 0 },
      ],
      { duration: TEMPOS.par - TEMPOS.batida + 15, delay: TEMPOS.batida - 15 },
    );
  }

  /** Volta para a mesa: ela já conta, e já responde, enquanto voa. */
  private voltar(i: number, de: string | null, calmo: boolean): void {
    if (calmo) this.corpo(i).animate([{ opacity: 0 }, { opacity: 1 }], TEMPOS.calmo);
    else if (de) this.voar(i, [{ transform: de }, { transform: 'none' }], { duration: TEMPOS.volta, easing: 'cubic-bezier(.3,.6,.35,1)' }, 902);
    else this.corpo(i).animate([{ opacity: 0, transform: 'scale(1.16)' }, { opacity: 1, transform: 'none' }], { duration: TEMPOS.volta, easing: 'ease-out' });
  }

  /** Um voo por peça: o novo toma o lugar do que houver. */
  private voar(i: number, quadros: Keyframe[], opcoes: KeyframeAnimationOptions, z: number): void {
    const peca = this.pecas[i];
    peca.hidden = false;
    peca.classList.remove('mj-dica');
    this.pintadas[i].dica = false;
    peca.classList.add('mj-voa');
    peca.style.setProperty('--z', String(z));
    const voo = this.corpo(i).animate(quadros, { ...opcoes, fill: 'forwards' });
    this.voando.get(i)?.cancel();
    this.voando.set(i, voo);
    voo.onfinish = () => this.pousar(i);
  }

  /** O voo acabou, ou não vale mais. */
  private pousar(i: number): void {
    const voo = this.voando.get(i);
    if (!voo) return;
    this.voando.delete(i);
    voo.cancel();
    this.golpes.get(i)?.remove();
    this.golpes.delete(i);
    this.pecas[i].classList.remove('mj-voa');
    this.pecas[i].hidden = !this.vista!.resta[i];
  }

  /* ---------------------------------------------------------------- A montagem */

  /** Camada por camada, na diagonal: cada peça cai de um pouco acima do lugar dela. */
  montar(): void {
    this.terminarMontagem();
    const { pos } = this.f;
    const fila = this.ordem.filter((i) => this.vista!.resta[i]).sort((a, b) => pos[a].z - pos[b].z || pos[a].x + pos[a].y - pos[b].x - pos[b].y);
    fila.forEach((i, k) => {
      const cai = this.corpo(i).animate(
        [
          { transform: 'translate(-5px,-30px) scale(1.16)', opacity: 0, easing: 'cubic-bezier(.5,0,.8,.6)' },
          { opacity: 1, offset: 0.4 },
          { transform: 'scale(.95)', offset: 0.68, easing: 'ease-out' },
          { transform: 'none', opacity: 1 },
        ],
        { duration: QUEDA, delay: (k / Math.max(1, fila.length - 1)) * (TEMPOS.montagem - QUEDA), fill: 'backwards' },
      );
      this.caindo.set(i, cai);
      cai.onfinish = () => this.caindo.delete(i);
    });
  }

  private terminarMontagem(): void {
    for (const cai of this.caindo.values()) cai.cancel();
    this.caindo.clear();
  }

  /** As que ainda não mostraram o desenho, na montagem ou na onda. */
  semVer(): Set<number> {
    const quais = new Set(this.porVirar);
    for (const [i, cai] of this.caindo) {
      const quanto = cai.effect!.getComputedTiming().progress;
      if (typeof quanto === 'number' && quanto < A_VISTA) quais.add(i);
    }
    return quais;
  }

  /* ---------------------------------------------------------------- A onda do Embaralhar */

  /** Cada peça afina, troca o desenho no próprio meio e abre. Só uma faixa da mesa vira por vez: ela nunca some. */
  private virarEmOnda(voltaram: readonly number[]): void {
    const vez = (i: number) => this.f.pos[i].x * 38 + this.f.pos[i].y * 6;
    const zero = Math.min(...[...this.porVirar].map(vez));
    // As do espaço chegam antes de virar.
    const espera = voltaram.length ? TEMPOS.volta : 0;
    const animar = (i: number, quadros: Keyframe[], opcoes: KeyframeAnimationOptions, fim?: (a: Animation) => void) => {
      const a = this.corpo(i).animate(quadros, opcoes);
      this.onda.add(a);
      a.onfinish = () => {
        this.onda.delete(a);
        fim?.(a);
      };
    };
    for (const i of this.porVirar) {
      animar(i, [{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 65, delay: vez(i) - zero + espera, fill: 'forwards', easing: 'ease-in' }, (a) => {
        this.porVirar.delete(i);
        this.pintar(i);
        a.cancel();
        animar(i, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 90, easing: 'ease-out' });
      });
    }
  }

  /** Um toque a termina. */
  terminarOnda(): void {
    const faltavam = [...this.porVirar];
    this.onda.forEach((a) => a.cancel());
    this.onda.clear();
    this.porVirar.clear();
    faltavam.forEach((i) => this.pintar(i));
  }

  /* ---------------------------------------------------------------- Respostas ao toque */

  /** A peça presa treme, e as que a prendem piscam uma vez. */
  negar(i: number, calmo: boolean): void {
    if (!calmo) this.corpo(i).animate([0, -2.5, 2.5, -1.5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 200);
    for (const j of quemPrende(this.f, this.vista!.resta, i)) {
      this.pecas[j].querySelector('.mj-anel')!.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 520);
    }
  }

  balancar(lugares: readonly number[]): void {
    for (const i of lugares) this.corpo(i).animate([0, -7, 6, -3, 0].map((g) => ({ transform: `${LEVANTADA} rotate(${g}deg)` })), { duration: 480, easing: 'ease-in-out' });
  }

  /* ---------------------------------------------------------------- Teclado */

  focar(): void {
    this.pecas[this.foco]?.focus({ preventScroll: true });
  }

  andar(tecla: string): void {
    const { resta } = this.vista!;
    const nova = pelaSeta(this.f, this.encaixe, resta, this.foco, tecla);
    if (nova < 0) return;
    const antiga = this.foco;
    this.foco = nova;
    for (const i of [antiga, nova]) this.pintar(i);
    this.focar();
  }
}
