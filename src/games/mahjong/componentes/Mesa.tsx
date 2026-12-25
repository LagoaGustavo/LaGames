/**
 * A mesa e o dedo (design, seção 5). A resposta sai ao encostar, não ao soltar. O desenho é da MesaNaTela; aqui o
 * toque, o clique do leitor de tela e o teclado viram "pegar".
 */
import { useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type Ref, type RefObject } from 'react';
import { ehSeta } from '../foco';
import { livre, type Formacao } from '../motor/geometria';
import { DUPLO, escolher, repetido, sob, type Encosto } from '../toque';
import type { ControleDoEspaco } from './Espaco';
import { MesaNaTela, type Jeito, type Vista } from './mesaNaTela';

export interface ControleDaMesa {
  focar(): void;
  /** As da dica. Se uma delas está no espaço, balança junto. */
  balancar(lugares: readonly number[]): void;
  /** O jeito da próxima mudança, quando não é uma jogada: chamar junto com a mudança. `montar` vale na hora, para a mesa que acabou de chegar. */
  proxima(jeito: Jeito): void;
}

interface Props extends Vista {
  ref: Ref<ControleDaMesa>;
  formacao: Formacao;
  /** As presas mais apagadas. */
  destacar: boolean;
  reduzido: boolean;
  /** Atrás de uma folha, ou depois do último par: nada responde. */
  inerte: boolean;
  /** Para onde as peças voam. */
  controleDoEspaco: RefObject<ControleDoEspaco | null>;
  /** Tocou numa livre. Se ela cabe no espaço, quem sabe é a partida. */
  aoPegar(i: number): void;
  aoTocarPresa(i: number): void;
}

export function Mesa({ ref, formacao, faces, resta, espaco, dica, destacar, reduzido, inerte, controleDoEspaco, aoPegar, aoTocarPresa }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const mesa = useRef<MesaNaTela>(null);
  const jeito = useRef<Jeito>('jogada');

  useLayoutEffect(() => {
    const nova = new MesaNaTela(raiz.current!, formacao, () => controleDoEspaco.current);
    mesa.current = nova;
    const vigia = new ResizeObserver(() => nova.medir());
    vigia.observe(raiz.current!);
    return () => {
      vigia.disconnect();
      nova.desmontar();
    };
  }, [formacao, controleDoEspaco]);

  const calmo = useRef(reduzido);
  useLayoutEffect(() => {
    calmo.current = reduzido;
  }, [reduzido]);
  useLayoutEffect(() => {
    mesa.current!.mostrar({ faces, resta, espaco, dica }, jeito.current, calmo.current);
    jeito.current = 'jogada';
  }, [formacao, faces, resta, espaco, dica]);

  useImperativeHandle(
    ref,
    () => ({
      focar: () => mesa.current!.focar(),
      balancar: (lugares) => {
        if (calmo.current) return;
        mesa.current!.balancar(lugares);
        controleDoEspaco.current?.balancar();
      },
      proxima: (novo) => {
        if (novo !== 'montar') jeito.current = novo;
        else if (!calmo.current) mesa.current!.montar();
      },
    }),
    [controleDoEspaco],
  );

  const negar = (i: number) => {
    mesa.current!.negar(i, reduzido);
    aoTocarPresa(i);
  };
  /** O teclado e o leitor de tela dizem qual peça é: não há ponto para procurar. */
  const acionar = (i: number) => {
    if (livre(formacao, resta, i)) aoPegar(i);
    else if (resta[i]) negar(i);
  };
  const pecaDe = (alvo: EventTarget) => Number((alvo as Element).closest<HTMLElement>('.mj-peca')?.dataset.i ?? -1);

  /**
   * Quem encosta já foi atendido, e o clique do fim do toque não vale de novo. Ele não tem par certo: com dois toques
   * bem rápidos, os dois cliques chegam depois do segundo encostar.
   */
  const encosta = useRef(false);
  const ultimo = useRef<Encosto>({ x: 0, y: 0, quando: -Infinity });
  const encostar = (ev: PointerEvent) => {
    encosta.current = true;
    if (ev.button) return;
    // Ninguém pega uma peça sem ter visto o desenho. A onda acaba no toque; a montagem segue, até a primeira jogada.
    const semVer = mesa.current!.semVer();
    mesa.current!.terminarOnda();
    const { left, top } = raiz.current!.getBoundingClientRect();
    const [x, y] = [ev.clientX - left, ev.clientY - top];
    const antes = ultimo.current;
    ultimo.current = { x, y, quando: ev.timeStamp };
    if (repetido(antes, ultimo.current, DUPLO)) return;
    const { encaixe } = mesa.current!;
    const debaixo = sob(formacao, encaixe, resta, x, y);
    // O leitor de tela também encosta, como um mouse, bem no meio da peça que leu: vale ela, e não a livre ao lado
    // ou a que está por cima.
    const lida = pecaDe(ev.target);
    const c = encaixe.caixas[lida];
    const pelaVoz = c && (lida !== debaixo || ev.pointerType === 'mouse') && Math.hypot(x - c.x - encaixe.w / 2, y - c.y - encaixe.h / 2) < 2;
    const i = pelaVoz ? lida : escolher(formacao, encaixe, resta, x, y);
    if (semVer.has(i >= 0 ? i : debaixo)) return;
    if (i >= 0) acionar(i);
    else if (debaixo >= 0) negar(debaixo);
  };
  /** O teclado chega por aqui, e também um leitor de tela que só clica, sem encostar. */
  const clicar = (ev: MouseEvent) => {
    if (ev.detail && encosta.current) return;
    const i = pecaDe(ev.target);
    const semVer = mesa.current!.semVer();
    mesa.current!.terminarOnda();
    if (i >= 0 && !semVer.has(i)) acionar(i);
  };
  const teclar = (ev: KeyboardEvent) => {
    if (ehSeta(ev.key)) {
      ev.preventDefault();
      mesa.current!.andar(ev.key);
    } else if (ev.repeat && ev.key === 'Enter') ev.preventDefault(); // Enter segurado pega uma vez só
  };

  return (
    <div
      ref={raiz}
      className={`mj-mesa${destacar ? '' : ' mj-sem-veu'}`}
      role="group"
      aria-label="Mesa. As setas andam entre as peças livres e Enter pega."
      inert={inerte}
      onPointerDown={encostar}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={clicar}
      onKeyDown={teclar}
    />
  );
}
