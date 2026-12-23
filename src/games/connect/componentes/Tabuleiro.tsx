/**
 * O tabuleiro: o piso, o dedo e as marcas da dica (docs/jogos/connect-design.md, seções 5 a 8).
 *
 * O dedo não espera o React: o SVG é desenhado uma vez e, durante o gesto, só as casas que mudaram são
 * trocadas, direto na página. O React entra ao soltar, quando a partida recebe os caminhos novos. O
 * que o dedo faz é decidido em gesto.ts, e o desenho sai de piso.ts, os dois sem tela e testados.
 *
 * Por cima do desenho há uma grade ARIA invisível, com uma casa de verdade para cada casa do piso: é
 * por ela que o teclado (setas, Enter ou Espaço) e o leitor de tela jogam. Os dois fazem o mesmo que
 * um toque do dedo: selecionar uma cor e levar a ponta dela até uma casa em linha reta.
 */
import { memo, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  atual,
  comecar,
  efeitoDe,
  foiToque,
  interromper,
  ligado,
  mesmosCaminhos,
  mover,
  pecasDe,
  pontaDe,
  situacao,
  tocar,
  type Gesto,
  type Situacao,
} from '../gesto';
import { nomeDaCor } from '../motor/cores';
import type { Caminho, Fase } from '../motor/geometria';
import {
  MARGEM,
  atrasoDoRejunte,
  casaDoPonto,
  casaPelaTecla,
  chaveDaCasa,
  lugarDaCasa,
  mapaDoPiso,
  pontoNoPiso,
  quadroDe,
  svgDaCasa,
  svgDaDica,
  svgDoAlvo,
  svgDoBrilho,
  svgDoPiso,
  textoDaCasa,
  type CasaDoPiso,
  type MarcasDaDica,
} from '../piso';
import { som } from '../som';

export type { MarcasDaDica };

export interface Selecao {
  cor: number;
  /** A peça de onde a cor sai quando ainda não tem caminho. */
  de: number;
}

export interface PropsDoTabuleiro {
  fase: Fase;
  caminhos: readonly Caminho[];
  bloquear: boolean;
  /** false: não aceita gesto (pausa, pronto). */
  ativo: boolean;
  /** O rejunte escuro. */
  pronto: boolean;
  /** A animação do piso pronto. */
  festa: boolean;
  reduzido: boolean;
  /** De onde o rejunte corre. */
  ultima: number;
  dica: MarcasDaDica | null;
  selecao: Selecao | null;
  aoSelecionar(s: Selecao | null): void;
  /** Ao soltar, só se mudou. */
  aoRiscar(caminhos: readonly Caminho[], ultima: number): void;
  /** A cada mudança durante o gesto (`riscando`) e uma vez ao terminar. */
  aoContar(s: Situacao, riscando: boolean): void;
  /** Um toque pula a festa. */
  aoTocarPronto(): void;
}

/** O `click` que vem logo depois de soltar é do mesmo toque; sem um soltar antes, é do leitor de tela. */
const CLIQUE_DO_PONTEIRO_MS = 500;

/* ------------------------------------------------------------------ O desenho */

/** Escreve no SVG e na grade só o que mudou. Não decide nada. */
class Desenho {
  readonly svg: SVGSVGElement;
  private readonly n: number;
  private readonly chao: readonly Element[];
  private readonly rejuntes: readonly SVGElement[];
  private readonly grupos: readonly SVGElement[];
  private readonly marcas: Element;
  private readonly brilhos: Element;
  private readonly casas: readonly HTMLElement[];
  private readonly vistas: (CasaDoPiso | null | undefined)[];
  private readonly chaves: (string | undefined)[];
  private readonly textos: string[] = [];
  private marcado = '';
  private festejando = false;

  constructor(quadro: HTMLElement, svg: SVGSVGElement, n: number) {
    const [chao, rejuntes, grupos, marcas, brilhos] = [...svg.children];
    this.svg = svg;
    // Animação acabada sai da casa: senão todas recomeçam quando o piso volta de trás da Config.
    svg.addEventListener('animationend', (ev) => (ev.target as Element).classList.remove('cn-p-c--nova', 'cn-p-c--pulo'));
    this.n = n;
    this.chao = [...chao.children];
    this.rejuntes = [...rejuntes.children] as SVGElement[];
    this.grupos = [...grupos.children] as SVGElement[];
    this.marcas = marcas;
    this.brilhos = brilhos;
    this.casas = [...quadro.querySelectorAll<HTMLElement>('[data-i]')];
    // Nada conferido ainda: a primeira pintura escreve todas as casas.
    this.vistas = new Array(n * n).fill(undefined);
    this.chaves = new Array(n * n).fill(undefined);
    marcas.innerHTML = '';
    brilhos.innerHTML = '';
    if (!this.casas.some((casa) => casa.tabIndex === 0)) this.parar(0);
  }

  /** Os caminhos. `animar`: os cacos novos assentam e as peças de um par recém-ligado pulam. */
  pintar(fase: Fase, caminhos: readonly Caminho[], animar: boolean): void {
    const novas: SVGElement[] = [];
    const pulam: SVGElement[] = [];
    mapaDoPiso(fase, caminhos).forEach((casa, i) => {
      const chave = chaveDaCasa(casa);
      if (chave === this.chaves[i]) return;
      const antes = this.vistas[i];
      this.chaves[i] = chave;
      this.vistas[i] = casa;
      const grupo = this.grupos[i];
      grupo.innerHTML = svgDaCasa(this.n, i, casa);
      grupo.classList.remove('cn-p-c--nova', 'cn-p-c--pulo');
      if (!animar || !casa) return;
      if (antes?.cor !== casa.cor) novas.push(grupo);
      else if (casa.peca && casa.ligado && !antes.ligado) pulam.push(grupo);
    });
    if (!novas.length && !pulam.length) return;
    // Uma medida só faz o navegador perceber que as classes saíram: a animação recomeça.
    this.svg.getBoundingClientRect();
    for (const grupo of novas) grupo.classList.add('cn-p-c--nova');
    for (const grupo of pulam) grupo.classList.add('cn-p-c--pulo');
  }

  /** O contorno tracejado das casas vazias, quando sobrou chão. */
  faltam(vazias: readonly number[]): void {
    this.chao.forEach((casa, i) => casa.classList.toggle('cn-p-casa--falta', vazias.includes(i)));
  }

  marcar(svg: string): void {
    if (svg === this.marcado) return;
    this.marcado = svg;
    this.marcas.innerHTML = svg;
  }

  acabamento(pronto: boolean, festa: boolean, reduzido: boolean, ultima: number): void {
    const comeca = festa && !this.festejando;
    this.festejando = festa;
    if (comeca) {
      this.grupos.forEach((grupo, i) => {
        const espera = `${atrasoDoRejunte(this.n, i, ultima)}ms`;
        grupo.classList.remove('cn-p-c--nova');
        grupo.style.setProperty('--espera', espera);
        this.rejuntes[i].style.setProperty('--espera', espera);
      });
      if (!reduzido) this.brilhos.innerHTML = svgDoBrilho(this.n);
    } else if (!festa && this.brilhos.childNodes.length) {
      this.brilhos.innerHTML = '';
    }
    this.svg.classList.toggle('cn-piso--reduzido', reduzido);
    this.svg.classList.toggle('cn-piso--pronto', pronto);
    this.svg.classList.toggle('cn-piso--festa', festa);
  }

  /** O que o leitor de tela diz de cada casa. `detalhes`: o que acrescentar em algumas delas. */
  rotular(detalhes: ReadonlyMap<number, string>): void {
    this.casas.forEach((casa, i) => {
      const detalhe = detalhes.get(i);
      const texto = textoDaCasa(this.n, i, this.vistas[i] ?? null) + (detalhe ? `, ${detalhe}` : '');
      if (texto === this.textos[i]) return;
      this.textos[i] = texto;
      casa.setAttribute('aria-label', texto);
    });
  }

  /** A casa que recebe o Tab: uma só parada para o tabuleiro inteiro. */
  parar(i: number): void {
    this.casas.forEach((casa, j) => (casa.tabIndex = i === j ? 0 : -1));
  }

  focar(i: number): void {
    this.casas[i].focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ O dedo */

/** Um dedo (ou o mouse) no tabuleiro, de encostar até soltar. */
interface Toque {
  ponteiro: number;
  tipo: string;
  /** A casa onde encostou. */
  casa: number;
  /** null: encostou onde não há nada para arrastar. */
  gesto: Gesto | null;
  /** Já riscou alguma coisa (mesmo que tenha recuado tudo depois). */
  mudou: boolean;
  /** Medidas de quando encostou: ler de novo a cada movimento atrasaria o desenho. */
  quadro: DOMRect;
  halo: { x: number; y: number };
}

interface Controle {
  /** As props mudaram, ou um gesto acabou: põe a página de acordo com elas. */
  sincronizar(): void;
  encerrar(): void;
}

function mesmaFase(a: Fase, b: Fase): boolean {
  return a === b || (a.n === b.n && a.pares.length === b.pares.length && a.pares.every(([x, y], cor) => x === b.pares[cor][0] && y === b.pares[cor][1]));
}

/**
 * Liga o dedo e o teclado à página. `props` devolve sempre as mais novas; `refazer` pede ao React uma
 * passada a mais, para a página voltar a seguir as props mesmo que a partida recuse o que foi riscado.
 */
function controlar(quadro: HTMLElement, props: () => PropsDoTabuleiro, refazer: () => void): Controle {
  const halo = quadro.querySelector<HTMLElement>('.cn-tabuleiro__halo')!;
  const fala = quadro.querySelector<HTMLElement>('.cn-tabuleiro__fala')!;
  let desenho: Desenho | null = null;
  let toque: Toque | null = null;
  let soltouEm = -Infinity;

  const falar = (texto: string) => {
    // O mesmo recado duas vezes seguidas só é lido de novo se o texto mudar.
    fala.textContent = fala.textContent === texto ? `${texto}\u00a0` : texto;
  };

  /* --- As marcas --- */

  /** O par que falta alcançar e, com a cor selecionada, a ponta de onde ela sai. */
  function alvos(caminhos: readonly Caminho[]): string {
    const { fase, selecao, pronto } = props();
    const gesto = toque?.mudou ? toque.gesto : null;
    const cor = gesto?.cor ?? selecao?.cor;
    if (cor === undefined || pronto) return '';
    const c = caminhos[cor];
    const saida = gesto?.traco[0] ?? c[0] ?? selecao!.de;
    const casas = ligado(fase, cor, c) ? [] : fase.pares[cor].filter((peca) => peca !== saida);
    if (!gesto) casas.push(pontaDe(caminhos, cor, saida));
    return casas.map((i) => svgDoAlvo(fase.n, i)).join('');
  }

  function marcar(caminhos: readonly Caminho[]): void {
    const { fase, dica } = props();
    desenho!.marcar((dica ? svgDaDica(fase.n, dica) : '') + alvos(caminhos));
  }

  /* --- O gesto --- */

  function moverHalo(t: Toque, e: PointerEvent): void {
    halo.style.transform = `translate(${e.clientX - t.halo.x}px, ${e.clientY - t.halo.y}px)`;
  }

  function encostar(e: PointerEvent): void {
    if (e.button !== 0) return;
    const p = props();
    if (p.pronto) {
      p.aoTocarPronto();
      return;
    }
    if (!p.ativo || !desenho) return;
    let { caminhos } = p;
    if (toque) {
      // Segundo dedo: ignorado. Já um primeiro dedo de novo quer dizer que o navegador engoliu o fim do outro.
      if (!e.isPrimary || e.pointerType !== toque.tipo) return;
      caminhos = terminar(true) ?? caminhos;
    }
    const { n } = p.fase;
    const medida = quadro.getBoundingClientRect();
    if (!medida.width) return;
    const ponto = pontoNoPiso(n, medida, e.clientX, e.clientY);
    const casa = casaDoPonto(n, ...ponto);
    const gesto = comecar(p.fase, caminhos, casa, { bloquear: p.bloquear, ponto });
    toque = { ponteiro: e.pointerId, tipo: e.pointerType, casa, gesto, mudou: false, quadro: medida, halo: { x: 0, y: 0 } };
    try {
      quadro.setPointerCapture(e.pointerId);
    } catch {
      // O dedo já saiu da tela: o gesto segue sem a captura.
    }
    if (!gesto) return;
    // Se algum pai tiver transform, o zero do aro não é o canto da tela: mede onde ele está.
    halo.style.transform = 'none';
    const repouso = halo.getBoundingClientRect();
    toque.halo = { x: repouso.left + repouso.width / 2, y: repouso.top + repouso.height / 2 };
    halo.style.borderColor = `var(--c${gesto.cor})`;
    moverHalo(toque, e);
    halo.classList.add('cn-tabuleiro__halo--aceso');
  }

  function arrastar(e: PointerEvent): void {
    const t = toque;
    if (!t || e.pointerId !== t.ponteiro) return;
    // No mouse, soltar o botão principal com outro ainda apertado não gera pointerup.
    if (t.tipo === 'mouse' && !(e.buttons & 1)) {
      soltar(e);
      return;
    }
    if (!t.gesto || !desenho) return;
    const p = props();
    const g = t.gesto;
    const antes = atual(g);
    const passos = g.traco.length;
    // Com o dedo rápido, vários pontos chegam num evento só.
    const juntos = e.getCoalescedEvents?.() ?? [];
    let mudou = false;
    for (const ponto of juntos.length ? juntos : [e]) {
      if (mover(g, ...pontoNoPiso(g.fase.n, t.quadro, ponto.clientX, ponto.clientY))) mudou = true;
    }
    moverHalo(t, e);
    if (!mudou) return;

    t.mudou = true;
    const agora = atual(g);
    desenho.pintar(g.fase, agora, !p.reduzido);
    desenho.faltam([]);
    marcar(agora);

    const efeito = efeitoDe(g, antes, passos);
    const passo = g.traco.length - 1;
    if (efeito === 'cortou') som.cortou();
    else if (efeito === 'ligou') som.ligou(passo);
    else if (efeito === 'casa') som.casa(passo);
    else som.recuar(passo);

    if (p.selecao) p.aoSelecionar(null);
    p.aoContar(situacao(g.fase, agora), true);
  }

  /**
   * Acaba o gesto e devolve os caminhos que ficaram; null: ele não riscou nada. `interrompido`: o
   * traço fica, mas as outras cores voltam.
   */
  function terminar(interrompido: boolean): readonly Caminho[] | null {
    const t = toque;
    if (!t) return null;
    toque = null;
    halo.classList.remove('cn-tabuleiro__halo--aceso');
    try {
      quadro.releasePointerCapture(t.ponteiro);
    } catch {
      // Já estava solto.
    }
    if (!t.gesto || !t.mudou) return null;
    const p = props();
    const g = t.gesto;
    const novo = interrompido ? interromper(g) : atual(g);
    desenho?.pintar(g.fase, novo, false);
    p.aoContar(situacao(g.fase, novo), false);
    if (!mesmosCaminhos(novo, g.base) && !mesmosCaminhos(novo, p.caminhos)) p.aoRiscar(novo, g.traco[g.traco.length - 1]);
    refazer();
    return novo;
  }

  function soltar(e: PointerEvent): void {
    const t = toque;
    if (!t || e.pointerId !== t.ponteiro) return;
    soltouEm = performance.now();
    terminar(false);
    const { n } = props().fase;
    if (!t.mudou && foiToque(n, t.casa, ...pontoNoPiso(n, t.quadro, e.clientX, e.clientY))) tocarNaCasa(t.casa);
  }

  function interrompido(e: PointerEvent): void {
    if (!toque || e.pointerId !== toque.ponteiro) return;
    soltouEm = performance.now();
    terminar(true);
  }

  /* --- Só com toques, teclado ou leitor de tela --- */

  /** Leva a cor selecionada até a casa; não dando, seleciona o que houver nela. Nunca apaga. */
  function tocarNaCasa(casa: number): void {
    const p = props();
    if (p.pronto) {
      p.aoTocarPronto();
      return;
    }
    if (!p.ativo || !desenho || toque) return;
    const { fase, caminhos, selecao } = p;

    if (selecao) {
      const { cor, de } = selecao;
      const novo = tocar(fase, caminhos, cor, pontaDe(caminhos, cor, de), casa);
      if (novo) {
        const ligou = ligado(fase, cor, novo[cor]);
        const passo = novo[cor].length - 1;
        desenho.pintar(fase, novo, !p.reduzido);
        if (ligou) som.ligou(passo);
        else som.casa(passo);
        falar(ligou ? `${nomeDaCor(cor)}: par ligado.` : `${nomeDaCor(cor)}: caminho até ${lugarDaCasa(fase.n, casa)}.`);
        p.aoRiscar(novo, casa);
        p.aoSelecionar(ligou ? null : selecao);
        refazer();
        return;
      }
    }

    const cor = pecasDe(fase).get(casa) ?? caminhos.findIndex((c) => c.includes(casa));
    if (cor < 0) {
      if (selecao) falar('Não há linha reta livre até aqui. Nenhuma cor selecionada.');
      p.aoSelecionar(null);
      return;
    }
    // Tocar de novo na ponta selecionada solta a cor.
    if (selecao?.cor === cor && casa === pontaDe(caminhos, cor, selecao.de)) {
      falar('Nenhuma cor selecionada.');
      p.aoSelecionar(null);
      return;
    }
    som.toque();
    falar(`Cor selecionada: ${nomeDaCor(cor)}.`);
    p.aoSelecionar({ cor, de: fase.pares[cor].includes(casa) ? casa : caminhos[cor][0] });
  }

  const casaDoAlvo = (e: Event): number | null => {
    const casa = (e.target as Element).closest<HTMLElement>('[data-i]');
    return casa ? Number(casa.dataset.i) : null;
  };

  function clicar(e: MouseEvent): void {
    if (performance.now() - soltouEm < CLIQUE_DO_PONTEIRO_MS) return;
    const casa = casaDoAlvo(e);
    // Pronto, o toque que pulou a festa já valeu ao encostar.
    if (casa !== null && !props().pronto) tocarNaCasa(casa);
  }

  function teclar(e: KeyboardEvent): void {
    const casa = casaDoAlvo(e);
    if (casa === null || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) tocarNaCasa(casa);
      return;
    }
    const para = casaPelaTecla(props().fase.n, casa, e.key);
    if (para === null) return;
    e.preventDefault();
    desenho?.focar(para);
  }

  /** O Tab volta para a casa em que a pessoa estava. */
  function receberFoco(e: FocusEvent): void {
    const casa = casaDoAlvo(e);
    if (casa !== null) desenho?.parar(casa);
  }

  const impedir = (e: Event) => e.preventDefault();

  /* --- Ligar e desligar --- */

  quadro.addEventListener('pointerdown', encostar);
  quadro.addEventListener('pointermove', arrastar);
  quadro.addEventListener('pointerup', soltar);
  quadro.addEventListener('pointercancel', interrompido);
  // Vem também depois de um soltar comum, mas aí o toque já acabou.
  quadro.addEventListener('lostpointercapture', interrompido);
  quadro.addEventListener('contextmenu', impedir);
  // O React registra touchstart como passivo, e aí o preventDefault não vale: por isso à mão.
  quadro.addEventListener('touchstart', impedir, { passive: false });
  quadro.addEventListener('click', clicar);
  quadro.addEventListener('keydown', teclar);
  quadro.addEventListener('focusin', receberFoco);

  return {
    sincronizar() {
      const p = props();
      const { fase } = p;
      const svg = quadro.querySelector('svg')!;
      if (desenho?.svg !== svg) desenho = new Desenho(quadro, svg, fase.n);

      if (toque?.gesto) {
        const { gesto, mudou } = toque;
        if (!mesmaFase(gesto.fase, fase)) {
          // Outra fase: o traço não vale mais nada.
          toque.mudou = false;
          terminar(true);
        } else if (!p.ativo || (!mudou && !mesmosCaminhos(gesto.base, p.caminhos))) {
          terminar(true);
        }
      } else if (toque && !p.ativo) {
        terminar(true);
      }

      // Com o dedo riscando, a página mostra o gesto; as props valem quando ele soltar.
      const riscando = toque?.gesto && toque.mudou ? toque.gesto : null;
      const caminhos = riscando ? atual(riscando) : p.caminhos;
      if (!riscando) {
        const s = situacao(fase, caminhos);
        desenho.pintar(fase, caminhos, false);
        desenho.faltam(s.sobrou ? s.vazias : []);
        desenho.rotular(detalhes(p));
      }
      marcar(caminhos);
      desenho.acabamento(p.pronto, p.festa, p.reduzido, p.ultima);
    },
    encerrar() {
      terminar(true);
      quadro.removeEventListener('pointerdown', encostar);
      quadro.removeEventListener('pointermove', arrastar);
      quadro.removeEventListener('pointerup', soltar);
      quadro.removeEventListener('pointercancel', interrompido);
      quadro.removeEventListener('lostpointercapture', interrompido);
      quadro.removeEventListener('contextmenu', impedir);
      quadro.removeEventListener('touchstart', impedir);
      quadro.removeEventListener('click', clicar);
      quadro.removeEventListener('keydown', teclar);
      quadro.removeEventListener('focusin', receberFoco);
    },
  };
}

/** O que o leitor de tela ouve a mais: as marcas da dica e a ponta selecionada. */
function detalhes({ dica, selecao, caminhos }: PropsDoTabuleiro): ReadonlyMap<number, string> {
  const textos = new Map<number, string>();
  dica?.olhar.forEach((casa) => textos.set(casa, 'a dica mostra aqui'));
  dica?.trecho.forEach((casa, j) => textos.set(casa, `${dica.tipo === 'erro' ? 'pedaço sem saída' : 'trecho da dica'}, casa ${j + 1}`));
  if (selecao) textos.set(pontaDe(caminhos, selecao.cor, selecao.de), 'selecionada');
  return textos;
}

/* ------------------------------------------------------------------ O componente */

export const Tabuleiro = memo(function Tabuleiro(props: PropsDoTabuleiro) {
  const { n } = props.fase;
  const quadro = useRef<HTMLDivElement>(null);
  const controle = useRef<Controle | null>(null);
  const recentes = useRef(props);
  const [, setVez] = useState(0);
  const ajuda = useId();

  // Antes dos efeitos comuns: ao sair da tela no meio do gesto, o traço chega à partida antes de ela fechar.
  useLayoutEffect(() => {
    const novo = controlar(
      quadro.current!,
      () => recentes.current,
      () => setVez((v) => v + 1),
    );
    controle.current = novo;
    return () => novo.encerrar();
  }, []);
  // A cada passada, sem lista de dependências: só o que mudou é escrito.
  useLayoutEffect(() => {
    recentes.current = props;
    controle.current!.sincronizar();
  });

  const margem = `${(100 * MARGEM) / (n * 100 + 2 * MARGEM)}%`;
  const lados = Array.from({ length: n }, (_, i) => i);
  return (
    <div className="cn-tabuleiro" ref={quadro}>
      <PisoVazio key={`piso${n}`} n={n} />
      <div key={`grade${n}`} className="cn-tabuleiro__grade" style={{ inset: margem }} role="grid" aria-label={`Tabuleiro ${n} por ${n}`} aria-describedby={ajuda}>
        {lados.map((y) => (
          <div key={y} className="cn-tabuleiro__linha" role="row">
            {lados.map((x) => (
              // O texto e a parada do Tab de cada casa são escritos pelo Desenho.
              <div key={x} className="cn-tabuleiro__casa" role="gridcell" data-i={y * n + x} />
            ))}
          </div>
        ))}
      </div>
      <p id={ajuda} hidden>
        As setas andam. Enter seleciona a cor da casa e, depois, leva o caminho até outra casa em linha reta.
      </p>
      <p className="cn-tabuleiro__fala" role="status" />
      <div className="cn-tabuleiro__halo" aria-hidden="true" />
    </div>
  );
});

/** O piso sem nada riscado. Só depende do tamanho: o React o escreve uma vez, e o Desenho cuida do resto. */
const PisoVazio = memo(function PisoVazio({ n }: { n: number }) {
  return <svg className="cn-piso" viewBox={quadroDe(n)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svgDoPiso({ n, pares: [] }, []) }} />;
});
