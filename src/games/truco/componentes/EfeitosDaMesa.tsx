/**
 * Os efeitos da mesa que tocam em todos os celulares ao mesmo tempo (design 5.1 a 5.3, 5.6 e 5.7;
 * plano da Fase 5, etapa 11), dentro do tampo, sem desenhar nada: dos eventos novos da visão, o
 * roteiro (roteiro.ts) diz o quê e quando; aqui cada toque espera o seu ponto no relógio da sala e
 * então soa, vibra e anima, fora do React (efeitos.ts), sem segurar nenhum toque:
 *
 * - **Dar as cartas:** o embaralhar, as 12 costas saindo do meio da mesa para cada lugar, uma por
 *   vez a partir do mão (as da minha mão também, se ela estiver fechada), e a vira.
 * - **A vaza:** aos 450 ms do ponto comum, o som e a vencedora em destaque (melou: o `melou`); no
 *   meio da mão, as cartas deslizam para quem levou e somem antes de a mesa limpar.
 * - **Correu:** as costas de quem correu viram, uma depois da outra.
 * - Os gritos, as respostas, a mão de onze e a de ferro, quem senta e o giz: os sons e as
 *   vibrações (as imagens são do Carimbo, da faixa da onze e da lousa).
 * - O que não é evento: "Sua vez" (o "toc" de madeira, a vibração curta e as costas que respiram
 *   uma vez, só no meu celular; na mão nova, depois de dar as cartas), a mesa que para
 *   ("Esperando…") e "Olha quem voltou" (o aviso da sala, quando a mesa anuncia).
 *
 * O som e a vibração seguem o Som da Config (som.ts); o movimento reduzido tira o voo, o giro e o
 * destaque (5.5). Tela escondida não guarda nada para depois.
 */
import { memo, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { anuncioDaVolta, ultimoEvento } from '../anuncios';
import { lugaresDaDupla } from '../consultas';
import { useTruco } from '../contexto';
import { darCartas, destacarVencedora, recolherVaza, respirarMao, virarCartas, type Desvio } from '../efeitos';
import {
  CARTAS_DADAS,
  ENTRE_CARTAS_DADAS_MS,
  VIBRA,
  ficouMinhaVez,
  mesaParou,
  momentoDoToque,
  roteiroDosEventos,
  toqueDaVolta,
  type EfeitoDoRoteiro,
  type Toque,
} from '../roteiro';
import { tocarSom, vibrar } from '../som';
import type { VisaoDoTruco } from '../tipos';

/** O meio de um elemento, na página. */
function meio(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** O desvio de `el` até `para` (px). */
function ate(el: Element, para: { x: number; y: number }): Desvio {
  const de = meio(el);
  return { dx: para.x - de.x, dy: para.y - de.y };
}

/** As cartas de um lugar na minha tela: as costas da plaquinha ou, se o lugar é o meu, a minha mão fechada. */
function cartasDoLugar(palco: HTMLElement, lugar: number, meuLugar: number | null): Element[] {
  if (lugar === meuLugar) {
    const mao = palco.querySelector('.tc-mao--minha');
    if (!mao || mao.classList.contains('tc-mao--aberta')) return [];
    return [...mao.querySelectorAll('.tc-vaga > .tc-mn')];
  }
  return [...palco.querySelectorAll(`[data-lugar="${lugar}"] .tc-plaquinha-costas > .tc-carta`)];
}

/** Faz o que o efeito pede, nas cartas desta tela (eu sempre embaixo). `esperaMs`: só o dar as cartas começa adiantado (escondidas até a vez delas). */
function aplicar(palco: HTMLElement, efeito: EfeitoDoRoteiro, visao: VisaoDoTruco, reduzido: boolean, esperaMs = 0): void {
  switch (efeito.tipo) {
    case 'dar': {
      const mesa = palco.querySelector('.tc-mesa');
      if (!mesa) return;
      const centro = meio(mesa);
      // Uma carta por vez, na ordem do jogo: a 1ª de cada um a partir do mão, depois a 2ª, a 3ª.
      const porLugar = [0, 1, 2, 3].map((lugar) => cartasDoLugar(palco, lugar, visao.meuLugar));
      const alvos: { el: Element; de: Desvio }[] = [];
      for (let i = 0; i < CARTAS_DADAS; i++) {
        const lugar = (efeito.primeiro + i) % 4;
        const el = porLugar[lugar]![Math.floor(i / 4)];
        if (el) alvos.push({ el, de: ate(el, centro) });
      }
      darCartas(alvos, ENTRE_CARTAS_DADAS_MS, reduzido, esperaMs);
      return;
    }
    case 'destaque': {
      const cartas = efeito.lugares.flatMap((lugar) => [...palco.querySelectorAll(`.tc-mesa-jogada[data-vaza="${efeito.vaza}"][data-jogou="${lugar}"] .tc-voo`)]);
      destacarVencedora(cartas, reduzido);
      return;
    }
    case 'recolher': {
      // Só se a vaza ainda está na mesa (alguém já pode ter jogado na seguinte).
      const avatar = efeito.para === null ? null : palco.querySelector(`[data-lugar="${efeito.para}"] .tc-plaquinha-avatar`);
      for (const el of palco.querySelectorAll(`.tc-mesa-jogada[data-vaza="${efeito.vaza}"] .tc-voo`)) {
        recolherVaza([el], avatar ? ate(el, meio(avatar)) : null, reduzido);
      }
      return;
    }
    case 'correu':
      virarCartas(
        lugaresDaDupla(efeito.dupla).flatMap((lugar) => cartasDoLugar(palco, lugar, visao.meuLugar)),
        reduzido,
      );
      return;
  }
}

export const EfeitosDaMesa = memo(function EfeitosDaMesa({ palco, reduzido }: { palco: RefObject<HTMLDivElement | null>; reduzido: boolean }) {
  const { visao, jogadores, ajusteDoRelogio, voltas } = useTruco();
  const atual = useRef({ visao, ajusteDoRelogio, reduzido });
  useLayoutEffect(() => {
    atual.current = { visao, ajusteDoRelogio, reduzido };
  });
  const relogios = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pendentes = relogios.current;
    return () => {
      pendentes.forEach(clearTimeout);
      pendentes.clear();
    };
  }, []);

  /**
   * Espera o ponto do toque e então soa, vibra e anima (ou pula, se atrasou demais). O dar as cartas
   * anima já, com a espera dentro: as costas da mão nova chegam nos lugares junto com o estado e
   * precisam sumir antes de aparecerem na tela (senão pulam para o meio da mesa e voltam). Na 1ª
   * visão da partida o tampo ainda não está na `ref` (o React liga a do pai depois dos efeitos dos
   * filhos): o dar espera o fim do commit, ainda antes de pintar.
   */
  const agendar = useRef((pedido: Toque) => {
    const momento = momentoDoToque(pedido.ponto, Date.now() + atual.current.ajusteDoRelogio);
    if (momento.tipo === 'pular') return;
    let toque = pedido;
    const dar = toque.efeito?.tipo === 'dar' ? toque.efeito : null;
    if (dar) {
      const darJa = () => {
        const el = palco.current;
        const esperaMs = Math.max(0, pedido.ponto - (Date.now() + atual.current.ajusteDoRelogio));
        if (el && document.visibilityState === 'visible') aplicar(el, dar, atual.current.visao, atual.current.reduzido, esperaMs);
      };
      if (palco.current) darJa();
      else queueMicrotask(darJa);
      toque = { ...toque, efeito: null };
    }
    if (momento.tipo === 'esperar') {
      const t = setTimeout(() => {
        relogios.current.delete(t);
        agendar.current(toque);
      }, momento.ms);
      relogios.current.add(t);
      return;
    }
    if (document.visibilityState !== 'visible') return;
    if (toque.som && momento.som) tocarSom(toque.som);
    if (toque.vibrar !== null) vibrar(toque.vibrar);
    const el = palco.current;
    if (toque.efeito && el) aplicar(el, toque.efeito, atual.current.visao, atual.current.reduzido);
  });

  // Os eventos novos de cada visão, e o que muda de uma visão para a outra. Antes de pintar: as
  // costas da mão nova somem já no primeiro quadro (o dar as cartas).
  const visto = useRef(0);
  const antes = useRef<VisaoDoTruco | null>(null);
  useLayoutEffect(() => {
    const toques = roteiroDosEventos(visao, visto.current);
    visto.current = Math.max(visto.current, ultimoEvento(visao));
    const anterior = antes.current;
    antes.current = visao;
    toques.forEach((t) => agendar.current(t));
    if (document.visibilityState !== 'visible') return;
    if (ficouMinhaVez(anterior, visao)) {
      const suaVez = () => {
        tocarSom('suaVez');
        vibrar(VIBRA.suaVez);
        const mao = palco.current?.querySelector('.tc-mao--minha:not(.tc-mao--aberta)') ?? null;
        respirarMao(mao, atual.current.reduzido);
      };
      // Na mão nova, depois de dar as cartas (as costas da mão ainda estão chegando): um evento, uma resposta.
      const vira = toques.find((t) => t.som === 'vira');
      const esperaMs = vira ? vira.ponto - (Date.now() + atual.current.ajusteDoRelogio) : 0;
      if (esperaMs > 0) {
        const t = setTimeout(() => {
          relogios.current.delete(t);
          if (document.visibilityState === 'visible') suaVez();
        }, esperaMs);
        relogios.current.add(t);
      } else suaVez();
    }
    if (mesaParou(anterior, visao)) tocarSom('esperando');
  }, [visao, palco]);

  // "Olha quem voltou: Duda!": o sininho, quando a mesa anuncia a volta (a regra é de anuncios.ts).
  const voltaVista = useRef(0);
  useEffect(() => {
    const novas = voltas.filter((v) => v.n < voltaVista.current);
    if (novas.length === 0) return;
    voltaVista.current = Math.min(...novas.map((v) => v.n));
    for (const v of novas) if (anuncioDaVolta(v, v.n, atual.current.visao, jogadores) !== null) agendar.current(toqueDaVolta(v.n, v.em));
  }, [voltas, jogadores]);

  return null;
});
