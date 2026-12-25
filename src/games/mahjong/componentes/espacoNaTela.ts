/**
 * O espaço na página, fora do React, como a mesa: cada peça guardada é um botão, e cada jogada mexe só no que mudou.
 * As peças em voo são da MesaNaTela. Aqui ficam as pousadas, e a mesa diz quanto esperar por ela.
 */
import { DESENHOS } from '../desenhos';
import { ESPACOS } from '../regras';
import { nomeNoEspaco } from '../textos';
import { mioloDaPeca } from './peca';

export interface VistaDoEspaco {
  faces: readonly number[];
  /** Os lugares das peças guardadas, na ordem em que entraram. */
  espaco: readonly number[];
  /** -1: nenhuma. */
  dica: number;
}

/** O que já está na tela, de cada peça. */
interface Guardada {
  botao: HTMLButtonElement;
  k: number;
  face: number;
}

export class EspacoNaTela {
  private readonly vagas: HTMLElement[];
  private readonly aro = document.createElement('i');
  private readonly guardadas = new Map<number, Guardada>();
  /** As que a última jogada pôs a escorregar. */
  private escorregando: Animation[] = [];
  private dica = -1;

  constructor(private readonly raiz: HTMLElement) {
    this.vagas = Array.from({ length: ESPACOS }, (_, k) => {
      const vaga = document.createElement('i');
      vaga.className = 'mj-vaga';
      vaga.style.setProperty('--k', String(k));
      return vaga;
    });
    this.aro.className = 'mj-aro';
    raiz.replaceChildren(...this.vagas, this.aro);
  }

  desmontar(): void {
    this.raiz.replaceChildren();
  }

  mostrar({ faces, espaco, dica }: VistaDoEspaco, calmo: boolean): void {
    const passo = this.vagas[1].offsetLeft - this.vagas[0].offsetLeft;
    const noFoco = [...this.guardadas.values()].find((g) => g.botao === document.activeElement);
    // Já veio outra jogada: quem esperava o par bater dá o lugar agora, porque a próxima peça pode estar a caminho dele.
    for (const { effect, currentTime } of this.escorregando) {
      const passou = Number(currentTime);
      if (passou < Number(effect!.getTiming().delay)) effect!.updateTiming({ delay: passou });
    }
    this.escorregando = [];
    for (const [i, { botao }] of this.guardadas) {
      if (espaco.includes(i)) continue;
      botao.remove();
      this.guardadas.delete(i);
    }
    let anterior = this.aro as HTMLElement;
    espaco.forEach((i, k) => {
      let g = this.guardadas.get(i);
      if (!g) {
        g = { botao: this.criar(i), k, face: -1 };
        this.guardadas.set(i, g);
        anterior.after(g.botao);
      } else if (g.k !== k && !calmo) {
        // De onde ela está à vista, que pode ser no meio de outro escorregão.
        const x = new DOMMatrix(getComputedStyle(g.botao).transform).m41 + (g.k - k) * passo;
        for (const a of g.botao.getAnimations()) if (a.id === 'escorrega') a.cancel();
        const anda = g.botao.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { id: 'escorrega', duration: 150, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
        this.escorregando.push(anda);
      }
      const { botao } = g;
      g.k = k;
      botao.style.setProperty('--k', String(k));
      if (g.face !== faces[i]) botao.innerHTML = mioloDaPeca(faces[i]);
      g.face = faces[i];
      botao.classList.toggle('mj-dica', i === dica);
      botao.ariaLabel = nomeNoEspaco(DESENHOS[g.face].nome, i === dica);
      anterior = botao;
    });
    this.raiz.classList.toggle('mj-lotado', espaco.length === ESPACOS);
    if (dica !== this.dica && !calmo) this.balancar(dica);
    this.dica = dica;
    // Quem devolveu pelo teclado segue na vizinha. Sem nenhuma, a mesa recolhe o foco.
    if (noFoco && !noFoco.botao.isConnected) this.guardadas.get(espaco[Math.min(noFoco.k, espaco.length - 1)])?.botao.focus({ preventScroll: true });
  }

  private criar(i: number): HTMLButtonElement {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'mj-peca';
    botao.dataset.i = String(i);
    return botao;
  }

  caixa(k: number): DOMRect {
    return this.vagas[k].getBoundingClientRect();
  }

  /** A peça i ainda vem voando: só aparece quando ela pousa. Até lá o toque é da que ainda se vê no lugar. */
  pousar(i: number, emMs: number, calmo: boolean): void {
    const botao = this.guardadas.get(i)?.botao;
    if (!botao) return;
    if (calmo) {
      botao.animate([{ opacity: 0 }, { opacity: 1 }], emMs);
      return;
    }
    botao.animate([{ opacity: 0, zIndex: 0 }, { opacity: 0, zIndex: 0 }], emMs);
    botao.firstElementChild!.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(.97)' }, { transform: 'none' }], { duration: 130, delay: emMs, easing: 'ease-out' });
  }

  /** As que sobraram só escorregam depois de o par bater. */
  escorregarDepois(ms: number): void {
    for (const a of this.escorregando) a.effect!.updateTiming({ delay: ms });
  }

  balancar(i: number): void {
    this.guardadas.get(i)?.botao.firstElementChild!.animate([0, -7, 6, -3, 0].map((g) => ({ transform: `translateY(-2px) rotate(${g}deg)` })), { duration: 480, easing: 'ease-in-out' });
  }

  /** Cheio e sem par: treme, e a moldura, que já estava ali apagada, acende por um instante. */
  negar(calmo: boolean): void {
    if (!calmo) this.raiz.animate([0, -5, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 260);
    this.aro.animate([{ opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }], 900);
  }
}
