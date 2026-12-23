/**
 * As animações com hora marcada (design 5), com Web Animations: só `transform` e `opacity`. Os tempos
 * são de roteiro.ts. As que não dependem do palpite (a letra que entra, o cursor, a folha que sobe)
 * estão em palavra.css.
 *
 * O React já desenhou o estado final; aqui cada peça chega até ele. Por isso nada precisa esperar uma
 * animação acabar, e cortar uma no meio nunca deixa a tela errada. No movimento reduzido, a Grade não
 * chama nenhuma.
 */
import type { Dica } from './motor/dicas';
import { ENTRA_MS, FAISCAS, FESTA, RAPIDO, RECUSA_MS, SOME_MS } from './roteiro';

const SAI = 'cubic-bezier(.2, .8, .3, 1)';
/** A ponte começa a engrossar com a peça vizinha já a caminho. */
const PONTE_DEPOIS = 0.3;
/** Passa um pouco do ponto e volta: a peça "encaixa". */
const MOLA = 'cubic-bezier(.3, 1.5, .5, 1)';

interface Opcoes {
  espera?: number;
  ritmo?: string;
  pseudo?: '::before' | '::after';
}

function mexer(el: Element | null | undefined, quadros: Keyframe[], ms: number, { espera = 0, ritmo = SAI, pseudo }: Opcoes = {}): void {
  // Navegador antigo sem Web Animations: fica o estado final, que já está na tela.
  el?.animate?.(quadros, { duration: ms, delay: espera, easing: ritmo, fill: 'backwards', pseudoElement: pseudo });
}

const crescer = (de: number): Keyframe[] => [{ transform: `scale(${de})` }, { transform: 'scale(1)' }];

/** A dica cresce no lugar; se a vizinha da esquerda também está certa, a ponte engrossa entre as duas. */
export function revelarCasa(casa: Element, dica: Dica, junta: boolean, ms: number): void {
  if (dica === 0) mexer(casa.firstElementChild, crescer(1.25), ms);
  else mexer(casa, crescer(dica === 2 ? 0.4 : 0.7), ms, { ritmo: MOLA, pseudo: '::before' });
  if (junta) {
    const engrossar = [{ transform: 'scaleY(0)' }, { transform: 'scaleY(.35)', offset: 0.3 }, { transform: 'scaleY(1)' }];
    mexer(casa.previousElementSibling, engrossar, ms, { espera: ms * PONTE_DEPOIS, ritmo: 'ease-out', pseudo: '::after' });
  }
}

/** Palavra recusada: o trilho vai e volta 6 px, 3 vezes. */
export function tremer(linha: Element | undefined): void {
  const quadros = [0, -6, 6, -6, 6, -6, 0].map((x) => ({ transform: `translateX(${x}px)` }));
  mexer(linha, quadros, RECUSA_MS, { ritmo: 'linear' });
}

/**
 * O acerto: a barra salta, a luz atravessa, o brilho abre, as letras pulam e as faíscas, se houver, saem
 * das emendas. `rapida`: na corrida, em um terço do tempo.
 */
export function festejar(linha: Element, rapida = false): void {
  const { barra, brilho, luz, salto, entreSaltos } = rapida ? RAPIDO : FESTA;
  const acha = (classe: string) => linha.querySelector(classe);
  mexer(acha('.pl-barra'), [{ transform: 'scale(1)' }, { transform: 'scale(1.03, 1.16)', offset: 0.35 }, { transform: 'scale(1)' }], barra, { ritmo: 'ease-out' });
  mexer(acha('.pl-brilho'), [{ opacity: 0 }, { opacity: 0.85, offset: 0.4 }, { opacity: 0.4 }], brilho);
  mexer(acha('.pl-luz'), [{ transform: 'translateX(-110%) skewX(-18deg)' }, { transform: 'translateX(360%) skewX(-18deg)' }], luz, { ritmo: 'ease-in-out' });
  linha.querySelectorAll('.pl-letra').forEach((letra, i) => {
    const pulo = [{ transform: 'none' }, { transform: 'translateY(-9px)', offset: 0.4 }, { transform: 'none' }];
    mexer(letra, pulo, salto, { espera: i * entreSaltos, ritmo: 'ease-out' });
  });
  linha.querySelectorAll('.pl-faisca').forEach((faisca, i) => {
    const { dx, dy } = FAISCAS[i];
    const voo = [
      { transform: 'translate(0, 0) scale(.3)', opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx * 1.2}px, ${dy * 1.2}px) scale(.5)`, opacity: 0 },
    ];
    mexer(faisca, voo, FESTA.faiscas, { espera: FESTA.faiscasDepois });
  });
}

/** Na festa, só a barra fica nítida. */
export function apagarAsOutras(linha: Element): void {
  mexerAsOutras(linha, [{ opacity: 1 }, { opacity: 0.4 }], FESTA.apagar);
}

/** A festa acabou: a grade inteira volta a ficar nítida, para rever a partida. */
export function acenderAsOutras(linha: Element): void {
  mexerAsOutras(linha, [{ opacity: 0.4 }, { opacity: 1 }], FESTA.acender);
}

function mexerAsOutras(linha: Element, quadros: Keyframe[], ms: number, espera = 0): void {
  for (const outra of linha.parentElement?.children ?? []) if (outra !== linha) mexer(outra, quadros, ms, { espera });
}

/* ------------------------------------------------------------------ A corrida (design 5.3) */

const SUMIR = [{ opacity: 1 }, { opacity: 0 }];

/** A palavra saiu: da grade dela, só a linha certa fica. */
export function deixarSo(linha: Element): void {
  mexerAsOutras(linha, SUMIR, RAPIDO.apagar, RAPIDO.apagarDepois);
}

/** A barra encolhe e voa até a ponta do que já encheu da trilha: é ali que ela entra. */
export function voar(linha: Element, cheio: Element): void {
  const de = linha.getBoundingClientRect();
  const para = cheio.getBoundingClientRect();
  const x = para.right - de.x - de.width / 2;
  const y = para.y + para.height / 2 - de.y - de.height / 2;
  const caminho = [
    { transform: 'none', opacity: 1 },
    { transform: `translate(${x * 0.7}px, ${y * 0.6}px) scale(.3)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x}px, ${y}px) scale(${para.height / de.height})`, opacity: 0.6 },
  ];
  mexer(linha, caminho, RAPIDO.voo, { ritmo: 'ease-in' });
}

/** A grade da palavra seguinte sobe e aparece; a que ficou, ou foi pulada, some. */
export function entrar(grade: Element): void {
  mexer(grade, [{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], ENTRA_MS);
}
export function sumir(grade: Element): void {
  mexer(grade, SUMIR, SOME_MS);
}

/** O contador que somou e a peça de quem acertou. */
export function pulsar(el: Element): void {
  mexer(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.35 }, { transform: 'scale(1)' }], RAPIDO.pulso, { ritmo: 'ease-out' });
}

/** A letra apagada some em 60 ms. É uma cópia: a de verdade já saiu da tela. */
export function letraSai(casa: HTMLElement, letra: string): void {
  if (!casa.animate) return;
  const copia = document.createElement('span');
  copia.className = 'pl-letra pl-saindo';
  copia.textContent = letra;
  casa.append(copia);
  copia.animate([{ opacity: 1 }, { opacity: 0 }], 60).onfinish = () => copia.remove();
}
