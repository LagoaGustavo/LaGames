/**
 * A mesa e o dedo (design, seção 5). A resposta sai ao encostar, não ao soltar. O desenho é da MesaNaTela; aqui o
 * toque, o clique do leitor de tela e o teclado viram "escolher" e "tirar".
 */
import { useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type Ref } from 'react';
import { ehSeta } from '../foco';
import { livre, type Formacao, type Par } from '../motor/geometria';
import { escolher, escolherPar, sob } from '../toque';
import { MesaNaTela, type Jeito, type Vista } from './mesaNaTela';

export interface ControleDaMesa {
  focar(): void;
  balancar(par: Readonly<Par>): void;
  /** O jeito da próxima mudança, quando não é uma jogada. Chamar junto com a mudança. */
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
  /** -1: soltou. */
  aoEscolher(i: number): void;
  aoTirar(a: number, b: number): void;
  aoTocarPresa(i: number): void;
  aoAssentar(): void;
}

export function Mesa({ ref, formacao, faces, resta, escolhida, dica, destacar, reduzido, inerte, aoEscolher, aoTirar, aoTocarPresa, aoAssentar }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const mesa = useRef<MesaNaTela>(null);
  const jeito = useRef<Jeito>('jogada');
  const assentar = useRef(aoAssentar);
  useLayoutEffect(() => {
    assentar.current = aoAssentar;
  });

  useLayoutEffect(() => {
    const nova = new MesaNaTela(raiz.current!, formacao, () => assentar.current());
    mesa.current = nova;
    const vigia = new ResizeObserver(() => nova.medir());
    vigia.observe(raiz.current!);
    return () => {
      vigia.disconnect();
      nova.desmontar();
    };
  }, [formacao]);

  const calmo = useRef(reduzido);
  useLayoutEffect(() => {
    calmo.current = reduzido;
  }, [reduzido]);
  useLayoutEffect(() => {
    mesa.current!.mostrar({ faces, resta, escolhida, dica }, jeito.current, calmo.current);
    jeito.current = 'jogada';
  }, [formacao, faces, resta, escolhida, dica]);

  useImperativeHandle(
    ref,
    () => ({
      focar: () => mesa.current!.focar(),
      balancar: (par) => {
        if (!calmo.current) mesa.current!.balancar(par);
      },
      proxima: (novo) => {
        jeito.current = novo;
      },
    }),
    [],
  );

  const jogar = (i: number) => {
    if (escolhida >= 0 && escolhida !== i && faces[escolhida] === faces[i]) aoTirar(escolhida, i);
    else aoEscolher(escolhida === i ? -1 : i);
  };
  const negar = (i: number) => {
    mesa.current!.negar(i, reduzido);
    aoTocarPresa(i);
  };
  /** O teclado e o leitor de tela dizem qual peça é: não há ponto para procurar. */
  const acionar = (i: number) => {
    if (livre(formacao, resta, i)) jogar(i);
    else if (resta[i]) negar(i);
  };
  const pecaDe = (alvo: EventTarget) => Number((alvo as Element).closest<HTMLElement>('.mj-peca')?.dataset.i ?? -1);

  /**
   * Quem encosta já foi atendido, e o clique do fim do toque não vale de novo. Ele não tem par certo: com dois toques
   * bem rápidos, os dois cliques chegam depois do segundo encostar.
   */
  const encosta = useRef(false);
  const encostar = (ev: PointerEvent) => {
    encosta.current = true;
    if (ev.button || mesa.current!.terminarOnda()) return;
    const { left, top } = raiz.current!.getBoundingClientRect();
    const [x, y] = [ev.clientX - left, ev.clientY - top];
    const { encaixe } = mesa.current!;
    const debaixo = sob(formacao, encaixe, resta, x, y);
    // O leitor de tela também encosta, como um mouse, bem no meio da peça que leu: vale ela, e não a livre ao lado
    // ou a que está por cima.
    const lida = pecaDe(ev.target);
    const c = encaixe.caixas[lida];
    if (c && (lida !== debaixo || ev.pointerType === 'mouse') && Math.hypot(x - c.x - encaixe.w / 2, y - c.y - encaixe.h / 2) < 2) return acionar(lida);
    const i = escolhida >= 0 ? escolherPar(formacao, encaixe, resta, faces, escolhida, x, y) : escolher(formacao, encaixe, resta, x, y);
    if (i >= 0) return jogar(i);
    if (debaixo >= 0) negar(debaixo);
    else if (escolhida >= 0) aoEscolher(-1);
  };
  /** O teclado chega por aqui, e também um leitor de tela que só clica, sem encostar. */
  const clicar = (ev: MouseEvent) => {
    if (ev.detail && encosta.current) return;
    const i = pecaDe(ev.target);
    if (i >= 0 && !mesa.current!.terminarOnda()) acionar(i);
  };
  const teclar = (ev: KeyboardEvent) => {
    if (ehSeta(ev.key)) {
      ev.preventDefault();
      mesa.current!.andar(ev.key);
    } else if (ev.repeat && ev.key === 'Enter') ev.preventDefault(); // Enter segurado escolhe uma vez só
  };

  return (
    <div
      ref={raiz}
      className={`mj-mesa${destacar ? '' : ' mj-sem-veu'}`}
      role="group"
      aria-label="Mesa. As setas andam entre as peças livres e Enter escolhe."
      inert={inerte}
      onPointerDown={encostar}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={clicar}
      onKeyDown={teclar}
    />
  );
}
