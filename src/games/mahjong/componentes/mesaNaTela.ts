/**
 * A mesa na página, fora do React: 72 peças em SVG são desenhadas uma vez, e cada jogada mexe só nas que mudaram.
 * Quem joga nunca espera uma animação: a peça que sai já não conta, e as outras respondem.
 */
import { DESENHOS } from '../desenhos';
import { livrePerto, pelaSeta } from '../foco';
import { livre, type Formacao, type Par, type Resta } from '../motor/geometria';
import { nomeDaPeca } from '../textos';
import { encaixar, quemPrende, type Encaixe } from '../toque';
import { mioloDaPeca, RAIOS } from './peca';

/** O que a mesa mostra. */
export interface Vista {
  faces: readonly number[];
  resta: Resta;
  /** -1: nenhuma. */
  escolhida: number;
  dica: Readonly<Par> | null;
}

/**
 * Como a mudança aparece. `jogada`: o par sai, e a peça desfeita volta. `onda`: o Rearranjar. `seca`: a mesa
 * inteira troca de uma vez.
 */
export type Jeito = 'jogada' | 'onda' | 'seca';

/** O que já está na tela, de cada peça. */
interface Pintada {
  tem: boolean;
  face: number;
  presa: boolean;
  escolhida: boolean;
  dica: boolean;
  foco: boolean;
}

const LEVANTADA = 'translate(-2px,-6px)';

export class MesaNaTela {
  encaixe: Encaixe;
  private readonly pecas: HTMLButtonElement[];
  private readonly pintadas: Partial<Pintada>[];
  private vista: Vista | null = null;
  /** A peça que recebe o Tab. */
  private foco = -1;
  /** As que ainda estão saindo. */
  private readonly saindo = new Set<number>();
  /** Na onda: as que ainda mostram o desenho antigo, e as animações em curso. */
  private readonly porVirar = new Set<number>();
  private readonly onda = new Set<Animation>();

  constructor(
    private readonly raiz: HTMLElement,
    private readonly f: Formacao,
    /** Nenhuma peça mais saindo. */
    private readonly aoAssentar: () => void,
  ) {
    this.pintadas = f.pos.map(() => ({}));
    this.pecas = f.pos.map((_, i) => {
      const peca = document.createElement('button');
      peca.type = 'button';
      peca.className = 'mj-peca';
      peca.tabIndex = -1;
      peca.dataset.i = String(i);
      return peca;
    });
    // De baixo para cima e, em cada camada, na ordem de leitura: é a ordem do leitor de tela.
    const ordem = [...f.pos.keys()].sort((a, b) => f.pos[a].z - f.pos[b].z || f.pos[a].y - f.pos[b].y || f.pos[a].x - f.pos[b].x);
    ordem.forEach((i, k) => {
      this.pecas[i].style.zIndex = String(k + 1);
    });
    this.encaixe = encaixar(f, { w: 0, h: 0 });
    this.medir();
    raiz.replaceChildren(...ordem.map((i) => this.pecas[i]));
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
    const antes = this.vista;
    this.vista = nova;
    const mudaram = (tem: 0 | 1) => (antes ? this.f.pos.flatMap((_, i) => (antes.resta[i] !== nova.resta[i] && nova.resta[i] === tem ? [i] : [])) : []);
    const sairam = mudaram(0);
    const voltaram = mudaram(1);
    const noFoco = document.activeElement;
    const tinhaFoco = this.pecas.some((peca) => peca === noFoco);

    if (nova.escolhida >= 0 && nova.escolhida !== antes?.escolhida) this.foco = nova.escolhida;
    // Quem pediu a dica pelo teclado chega à mesa por uma das duas.
    if (nova.dica && nova.dica !== antes?.dica) this.foco = nova.dica[0];
    if (this.foco < 0 || !livre(this.f, nova.resta, this.foco)) this.foco = livrePerto(this.f, this.encaixe, nova.resta, this.foco);
    if (jeito === 'onda' && !calmo) this.pintadas.forEach((p, i) => p.tem && nova.resta[i] && this.porVirar.add(i));
    if (jeito === 'jogada' && sairam.length === 2) this.sair(sairam[0], sairam[1], calmo);

    for (let i = 0; i < this.f.n; i++) this.pintar(i);
    if (this.porVirar.size) this.virarEmOnda();
    if (jeito === 'jogada' && !calmo) for (const i of voltaram) this.corpo(i).animate([{ opacity: 0, transform: 'scale(1.16)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'ease-out' });
    if (tinhaFoco && this.pecas[this.foco] !== noFoco) this.focar();
  }

  private pintar(i: number): void {
    const { faces, resta, escolhida, dica } = this.vista!;
    const peca = this.pecas[i];
    const p = this.pintadas[i];
    const tem = resta[i] === 1;
    if (p.tem !== tem) {
      if (tem) this.trazer(i);
      else if (!this.saindo.has(i)) peca.hidden = true;
      p.tem = tem;
    }
    if (!tem) return;
    const nova: Pintada = {
      tem,
      face: this.porVirar.has(i) ? p.face! : faces[i],
      presa: !livre(this.f, resta, i),
      escolhida: escolhida === i,
      dica: dica?.includes(i) ?? false,
      foco: this.foco === i,
    };
    if (p.face !== nova.face) peca.innerHTML = mioloDaPeca(nova.face);
    if (p.presa !== nova.presa) peca.classList.toggle('mj-presa', nova.presa);
    if (p.dica !== nova.dica) peca.classList.toggle('mj-dica', nova.dica);
    if (p.foco !== nova.foco) peca.tabIndex = nova.foco ? 0 : -1;
    if (p.escolhida !== nova.escolhida) {
      peca.classList.toggle('mj-escolhida', nova.escolhida);
      peca.ariaPressed = String(nova.escolhida);
    }
    if (p.face !== nova.face || p.presa !== nova.presa || p.dica !== nova.dica) {
      peca.ariaLabel = nomeDaPeca(DESENHOS[nova.face].nome, !nova.presa, this.f.pos[i], nova.dica);
    }
    this.pintadas[i] = nova;
  }

  private corpo(i: number): Element {
    return this.pecas[i].firstElementChild!;
  }

  /* ---------------------------------------------------------------- O par sai */

  private sair(a: number, b: number, calmo: boolean): void {
    const { caixas, w, h } = this.encaixe;
    const meio = { x: (caixas[a].x + caixas[b].x) / 2, y: (caixas[a].y + caixas[b].y) / 2 };
    [a, b].forEach((i, k) => {
      const peca = this.pecas[i];
      const porCima = k === 0;
      this.saindo.add(i);
      peca.classList.remove('mj-escolhida', 'mj-dica');
      Object.assign(this.pintadas[i], { escolhida: false, dica: false, foco: false });
      peca.classList.add('mj-sai');
      peca.style.setProperty('--z', String(porCima ? 901 : 900));
      peca.tabIndex = -1;
      const la = `translate(${meio.x - caixas[i].x}px,${meio.y - caixas[i].y}px)`;
      const anda = calmo
        ? this.corpo(i).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })
        : this.corpo(i).animate(
            [
              { transform: `${LEVANTADA} scale(1.05)`, easing: 'cubic-bezier(.5,.05,.75,.5)' },
              { transform: `${la} scale(1.24)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6,0,1,1)' },
              { transform: `${la} scale(.9)`, opacity: 1, offset: 0.5, easing: 'cubic-bezier(.2,.8,.4,1)' },
              { transform: `${la} scale(1)`, opacity: porCima ? 1 : 0, offset: 0.68 },
              { transform: `${la} scale(1)`, opacity: 0 },
            ],
            { duration: 320, fill: 'forwards' },
          );
      anda.onfinish = () => {
        anda.cancel();
        peca.hidden = true;
        this.assentar(i);
      };
    });
    if (calmo) return;
    const golpe = document.createElement('i');
    golpe.className = 'mj-golpe';
    golpe.innerHTML = RAIOS;
    golpe.style.left = `${meio.x + w / 2}px`;
    golpe.style.top = `${meio.y + h / 2}px`;
    this.raiz.append(golpe);
    golpe.animate(
      [
        { transform: 'scale(.6)', opacity: 0, offset: 0 },
        { transform: 'scale(.6)', opacity: 0, offset: 0.45 },
        { transform: 'scale(.86)', opacity: 1, offset: 0.52, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: 'scale(1.25)', opacity: 0 },
      ],
      { duration: 320, fill: 'forwards' },
    ).onfinish = () => golpe.remove();
  }

  /** A peça volta para a mesa, mesmo que ainda estivesse saindo. */
  private trazer(i: number): void {
    const peca = this.pecas[i];
    for (const a of peca.getAnimations({ subtree: true })) a.cancel();
    peca.hidden = false;
    if (this.saindo.has(i)) this.assentar(i);
  }

  private assentar(i: number): void {
    this.saindo.delete(i);
    this.pecas[i].classList.remove('mj-sai');
    if (!this.saindo.size) this.aoAssentar();
  }

  /* ---------------------------------------------------------------- A onda do Rearranjar */

  /** Cada peça afina, troca o desenho no próprio meio e abre. Só uma faixa da mesa vira por vez: ela nunca some. */
  private virarEmOnda(): void {
    const vez = (i: number) => this.f.pos[i].x * 38 + this.f.pos[i].y * 6;
    const zero = Math.min(...[...this.porVirar].map(vez));
    const animar = (i: number, quadros: Keyframe[], opcoes: KeyframeAnimationOptions, fim?: (a: Animation) => void) => {
      const a = this.corpo(i).animate(quadros, opcoes);
      this.onda.add(a);
      a.onfinish = () => {
        this.onda.delete(a);
        fim?.(a);
      };
    };
    for (const i of this.porVirar) {
      animar(i, [{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 65, delay: vez(i) - zero, fill: 'forwards', easing: 'ease-in' }, (a) => {
        this.porVirar.delete(i);
        this.pintar(i);
        a.cancel();
        animar(i, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 90, easing: 'ease-out' });
      });
    }
  }

  /** false: não havia onda. Com ela em curso, um toque só a termina: ninguém escolhe peça sem ter visto o desenho. */
  terminarOnda(): boolean {
    if (!this.onda.size) return false;
    this.onda.forEach((a) => a.cancel());
    this.onda.clear();
    const faltavam = [...this.porVirar];
    this.porVirar.clear();
    faltavam.forEach((i) => this.pintar(i));
    return true;
  }

  /* ---------------------------------------------------------------- Respostas ao toque */

  /** A peça presa treme, e as que a prendem piscam uma vez. */
  negar(i: number, calmo: boolean): void {
    if (!calmo) this.corpo(i).animate([0, -2.5, 2.5, -1.5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 200);
    for (const j of quemPrende(this.f, this.vista!.resta, i)) {
      this.pecas[j].querySelector('.mj-anel')!.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 520);
    }
  }

  balancar(par: Readonly<Par>): void {
    for (const i of par) this.corpo(i).animate([0, -7, 6, -3, 0].map((g) => ({ transform: `${LEVANTADA} rotate(${g}deg)` })), { duration: 480, easing: 'ease-in-out' });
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
