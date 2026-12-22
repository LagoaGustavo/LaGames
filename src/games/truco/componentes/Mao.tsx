/**
 * A mão ([7]): as cartas de costas; segurar a área da mão abre o leque de face acima do dedo,
 * deslizar escolhe, subir leva a carta à mesa e soltar joga (na área "Coberta", de costas). Quem
 * decide é a máquina pura de gestoDaMao.ts; aqui ficam as medidas da tela, os ponteiros e o PA das
 * manilhas.
 *
 * - Cada carta é uma `CartaNaMao` dentro de uma **vaga** (o elemento que a mão posiciona); as vagas
 *   são irmãs entre si, porque o PA muda o z-index delas. Fechadas, ficam lado a lado no meio da
 *   mão (CSS); abertas, cada vaga vai do lugar dela até o leque com um `transform`.
 * - **Manilhas** (design 2.6): ao abrir, `tocarPA` com o completo na 1ª abertura de cada mão e o
 *   curto ao reabrir (`criarMemoriaDoPA`); o dedo vai para `PararPA.dedo` (o reflexo da Carta
 *   rara); soltar desliga tudo na hora. Fechada, a mão é o verso, igual com ou sem manilha. Na
 *   mão de ferro as cartas continuam de costas, sem PA.
 * - **Toques** (7.1): a área tem `touch-action: none`, sem seleção nem menu do toque longo, e
 *   prende o ponteiro; começa 28 px para dentro de cada lado (o "voltar" do sistema mora ali).
 *   No teclado, Espaço ou Enter seguram para ver; jogar pelo teclado (e pelo leitor de tela) é com
 *   "Mostrar a mão sem segurar" (MaoSemSegurar.tsx, etapa 12).
 * - **Mão de onze** ([11], etapa 8): na decisão, a mesma área mostra a mão do parceiro quando a
 *   tela troca (`alheia`): as manilhas dele no estado parado, sem PA; trocar com a mão aberta (o
 *   outro dedo no botão) não fecha o leque, só apaga o PA ou toca o curto de novo. Um rótulo acima
 *   do leque diz de quem são ("Suas cartas" / "Cartas de Bia").
 * - **Sem conexão** ([14], etapa 9): `travada` fecha a mão (sem jogar) e ela não abre até a sala
 *   voltar; as costas ficam como estão.
 * - **Etapa 11:** o estilo das manilhas vem da Config e a vibração do PA segue o Som (`vibrar`); o
 *   "tic" de papel a cada troca da mira (só aqui, 5.6); a carta jogada leva o ponto onde o dedo a
 *   soltou (o voo sai dali, Mesa.tsx); a mão que abre no meio de "dar as cartas" termina o voo das
 *   costas na hora; e, com a carta levada, o "Solte para jogar" desce para logo acima do leque
 *   quando a carta cobre o alto da área (`rotuloDoSoltar`).
 */
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { cabeOLeque, type CartaDaMinhaMao } from '../consultas';
import { useFechaNoVoltar } from '../contexto';
import {
  ALTURA_POR_LARGURA,
  ERGUE_DA_MIRA,
  FECHADA,
  alturaAberta,
  avancar,
  cartaLevada,
  escalaDoLeque,
  larguraDaCartaNaMao,
  type Alvo,
  type EfeitoDoGesto,
  type EventoDoGesto,
  type Gesto,
  type GestoAberto,
  type Medidas,
  type Ponto,
  type Retangulo,
} from '../gestoDaMao';
import { criarMemoriaDoPA, forcaNaMao, type EstiloDasManilhas } from '../manilhas/roteiro';
import type { Carta } from '../motor/cartas';
import { TEXTO_SEGURE_PARA_VER, textoDaMao } from '../textos';
import { ID_DE_DAR } from '../efeitos';
import { tocarSom } from '../som';
import { CartaNaMao } from './manilhas/CartaNaMao';
import { tocarPA, type PararPA } from './manilhas/pa';

/** O anel da dupla por fora da carta da mesa: o teto do leque fica abaixo dele. */
const ANEL_DA_MESA = 4;
/** Entre o "Solte para jogar" e o leque, quando ele desce (px). */
const MARGEM_DO_ROTULO = 8;

/** As camadas da mesa que a mão mede e usa (Partida.tsx monta). */
export interface PalcoDaMao {
  /** O tampo: o palco do PA (e o que treme no zap). */
  tampo: RefObject<HTMLDivElement | null>;
  /** Atrás da mão (`FundoDoPA`). */
  fundo: RefObject<HTMLDivElement | null>;
  /** Por cima de tudo (`CeuDoPA`). */
  ceu: RefObject<HTMLDivElement | null>;
  /** A mesa: soltar acima da borda de baixo dela joga. */
  mesa: RefObject<HTMLDivElement | null>;
  /** O lugar da carta à minha frente na mesa: a borda de baixo dela é o teto do leque. */
  teto: RefObject<HTMLDivElement | null>;
  /** A área "Coberta". */
  coberta: RefObject<HTMLDivElement | null>;
}

/** O que a mesa e a linha da vez precisam saber do gesto. */
export interface ResumoDoGesto {
  aberta: boolean;
  /** Levando uma carta: onde o dedo está. null sem carta levada. */
  levando: Alvo | null;
  /** O leque coube acima do dedo (sem ele, a vaza aparece em miniatura na linha da vez). */
  cabe: boolean;
  /**
   * A carta levada cobre o "Solte para jogar" no alto da área de soltar: onde ele fica então (px do
   * alto da área até o alto dele), logo acima do leque aberto. null: no lugar dele, no alto.
   */
  rotuloDoSoltar: number | null;
}

export const MAO_FECHADA: ResumoDoGesto = { aberta: false, levando: null, cabe: true, rotuloDoSoltar: null };

export interface PropsDaMao {
  palco: PalcoDaMao;
  cartas: readonly CartaDaMinhaMao[];
  vira: Carta;
  /** Mão de ferro: de costas mesmo aberta, sem PA. */
  ferro: boolean;
  /** O que identifica a mão dada: mudou, o gesto fecha e o próximo PA é o completo. */
  chave: string;
  podeJogar: boolean;
  podeCobrir: boolean;
  /** Minha vez: as costas ganham um brilho suave ([6]). */
  suaVez: boolean;
  /** "Segure para ver" nas costas (as 3 primeiras mãos do aparelho). */
  dica: boolean;
  estilo: EstiloDasManilhas;
  /** O PA vibra (segue o Som da Config: desligado, sem vibração). */
  vibrar: boolean;
  reduzido: boolean;
  aoMudar: (resumo: ResumoDoGesto) => void;
  /** `de`: onde o dedo soltou a carta (px da página), de onde ela voa para a mesa. */
  aoJogar: (carta: CartaDaMinhaMao, coberta: boolean, de: Ponto | null) => void;
  /** Subiu a carta sem poder jogar (a linha da vez diz por quê). */
  aoRecusar: () => void;
  /** As cartas à vista são do parceiro (decisão da mão de onze): manilhas paradas, sem PA. */
  alheia?: boolean;
  /** O rótulo acima do leque aberto ("Suas cartas" / "Cartas de Bia"); null, nenhum. */
  rotulo?: string | null;
  /** O rótulo da área para o leitor de tela; sem ele, "Sua mão: 3 cartas. Segure para ver.". */
  rotuloDaArea?: string;
  /** Sem conexão: a mão fecha e não abre. */
  travada?: boolean;
}

/** Fora do componente: com uma função nova a cada desenho, o React refaria o ouvinte a cada passo do dedo. */
function assinarRedimensionar(avisar: () => void): () => void {
  window.addEventListener('resize', avisar);
  return () => window.removeEventListener('resize', avisar);
}

/** A largura da janela, acompanhando o redimensionar (a carta da mão segue a tela). */
export function useLarguraDaJanela(): number {
  return useSyncExternalStore(assinarRedimensionar, () => window.innerWidth);
}

function retangulo(el: Element | null | undefined): Retangulo | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, largura: r.width, altura: r.height };
}

/** Quanto dois retângulos se cobrem (px²). */
function cobre(a: Retangulo, b: Retangulo): number {
  const largura = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x);
  const altura = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y);
  return largura > 0 && altura > 0 ? largura * altura : 0;
}

/** O "Solte para jogar", a área de soltar e o alto do que fica por cima do pé dela (os marcadores das vazas). */
interface AreaDoSoltar {
  rotulo: Retangulo;
  caixa: Retangulo;
  /** O alto dos marcadores das vazas, quando eles ficam embaixo do rótulo (o rótulo não desce além dele). */
  limite: number;
}

/**
 * Onde fica o "Solte para jogar" com a carta levada: no alto da área de soltar (o lugar dele) ou,
 * quando a carta cobre o alto mais do que cobriria embaixo, logo acima do leque aberto (o pé da área
 * fica atrás das cartas da mão) e dos marcadores das vazas. Devolve o deslocamento do alto da área
 * até ele, ou null (no alto).
 */
function rotuloDoSoltar(gesto: Gesto, area: AreaDoSoltar | null, larguraDaCarta: number): number | null {
  if (gesto.fase !== 'levando' || area === null) return null;
  const { rotulo, caixa, limite } = area;
  const largura = larguraDaCarta * gesto.escala;
  const altura = largura * ALTURA_POR_LARGURA;
  const centro = cartaLevada(gesto);
  const carta = { x: centro.x - largura / 2, y: centro.y - altura / 2, largura, altura };
  // O alto do leque (as cartas que ficaram na mão), ou o pé da área, o que vier primeiro.
  const topoDoLeque = Math.min(...gesto.leque.filter((_, i) => i !== gesto.mira).map((c) => c.y - altura / 2), Infinity);
  const embaixo = Math.min(caixa.y + caixa.altura, topoDoLeque, limite) - MARGEM_DO_ROTULO - rotulo.altura;
  if (embaixo <= rotulo.y + rotulo.altura) return null;
  const pe = { ...rotulo, y: embaixo };
  return cobre(carta, rotulo) > cobre(carta, pe) ? Math.round(embaixo - caixa.y) : null;
}

/** O transform de cada vaga: fechada, nenhum; aberta, do lugar dela até o leque; levada, até o dedo. */
function transformDaVaga(gesto: Gesto, i: number): string | undefined {
  if (gesto.fase === 'fechada') return undefined;
  const de = gesto.fechadas[i];
  const para = gesto.leque[i];
  if (!de || !para) return undefined;
  if (gesto.fase === 'levando' && i === gesto.mira) {
    const levada = cartaLevada(gesto);
    return `translate(${levada.x - de.x}px, ${levada.y - de.y}px) scale(${gesto.escala})`;
  }
  const ergue = i === gesto.mira ? ERGUE_DA_MIRA : 0;
  return `translate(${para.x - de.x}px, ${para.y - de.y - ergue}px) rotate(${para.giro}deg) scale(${gesto.escala})`;
}

export const Mao = memo(function Mao(props: PropsDaMao) {
  const { palco, cartas, vira, ferro, chave, suaVez, dica, estilo, reduzido, alheia = false, rotulo = null, rotuloDaArea, travada = false } = props;
  const [gesto, setGesto] = useState<Gesto>(FECHADA);
  const atual = useRef<Gesto>(FECHADA);
  const medidas = useRef<Medidas | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const vagas = useRef<(HTMLDivElement | null)[]>([]);
  const parar = useRef<PararPA | null>(null);
  /** Onde a área da mão estava quando o dedo encostou (o rótulo acima do leque é posto a partir dela). */
  const origem = useRef({ x: 0, y: 0 });
  const [memoria] = useState(criarMemoriaDoPA);
  const largura = larguraDaCartaNaMao(useLarguraDaJanela());
  /** O "Solte para jogar" no alto da área de soltar e a área (medidos quando o dedo encosta). */
  const areaDoSoltar = useRef<AreaDoSoltar | null>(null);

  // O que muda a cada visão chega aos ponteiros pela referência (os ouvintes não são refeitos).
  const ultimas = useRef(props);
  useLayoutEffect(() => {
    ultimas.current = props;
  });

  const medir = useCallback((): Medidas | null => {
    const tampo = palco.tampo.current;
    const mesa = palco.mesa.current;
    const mao = area.current;
    const primeira = vagas.current[0];
    if (!tampo || !mesa || !mao || !primeira) return null;
    const t = tampo.getBoundingClientRect();
    const m = mesa.getBoundingClientRect();
    const a = mao.getBoundingClientRect();
    origem.current = { x: a.left, y: a.top };
    const zona = mesa.querySelector('.tc-zona-soltar');
    const rotulo = retangulo(zona?.firstElementChild);
    const caixa = retangulo(zona);
    const vazas = retangulo(mesa.querySelector('.tc-mesa-vazas'));
    // Os marcadores ficam por cima da área (z-index): o rótulo não desce até eles, se estiverem embaixo dele.
    const sobMarcadores = vazas !== null && rotulo !== null && vazas.x < rotulo.x + rotulo.largura && rotulo.x < vazas.x + vazas.largura;
    areaDoSoltar.current = rotulo && caixa ? { rotulo, caixa, limite: sobMarcadores ? vazas.y : Infinity } : null;
    const larguraDaCarta = primeira.offsetWidth;
    const escala = escalaDoLeque(window.innerWidth);
    const teto = (palco.teto.current?.getBoundingClientRect().bottom ?? m.bottom) + ANEL_DA_MESA;
    const fechadas = ultimas.current.cartas.map((_, i) => {
      const vaga = vagas.current[i];
      return vaga ? { x: a.left + vaga.offsetLeft + vaga.offsetWidth / 2, y: a.top + vaga.offsetTop + vaga.offsetHeight / 2 } : { x: a.left, y: a.top };
    });
    return {
      tela: window.innerWidth,
      esquerda: t.left,
      direita: t.right,
      fimDaMesa: m.bottom,
      teto,
      tetoSemEspaco: a.top,
      cabe: cabeOLeque({ teto, meioDaMao: (a.top + a.bottom) / 2, alturaDoLeque: alturaAberta(larguraDaCarta, escala) }),
      larguraDaCarta,
      escala,
      fechadas,
      coberta: null,
      podeJogar: false,
    };
  }, [palco]);

  /** O PA das manilhas da minha mão, no leque aberto (nunca na de ferro, nunca na mão do parceiro). */
  const comecarPA = useCallback(
    (aberto: GestoAberto, dedo: { x: number; y: number }) => {
      const agora = ultimas.current;
      const tampo = palco.tampo.current;
      const ceu = palco.ceu.current;
      parar.current?.();
      parar.current = null;
      if (agora.ferro || agora.alheia || !tampo || !ceu) return;
      const t = tampo.getBoundingClientRect();
      parar.current = tocarPA({
        estilo: agora.estilo,
        vagas: vagas.current.slice(0, agora.cartas.length),
        forcas: agora.cartas.map((c) => (c.carta === 'virada' ? 0 : forcaNaMao(c.carta, agora.vira))),
        palco: { ceu, fundo: palco.fundo.current, tremor: tampo },
        pa: memoria(agora.chave),
        vibrar: agora.vibrar,
        reduzido: agora.reduzido,
        leque: {
          centros: aberto.leque.map((c) => c.x - t.left),
          largura: (medidas.current?.larguraDaCarta ?? largura) * aberto.escala,
          escala: aberto.escala,
          larguraDoPalco: t.width,
        },
      });
      parar.current.dedo(dedo.x, dedo.y);
    },
    [palco, memoria, largura],
  );

  const aplicar = useCallback(
    (efeito: EfeitoDoGesto, novo: Gesto, dedo: { x: number; y: number }) => {
      const agora = ultimas.current;
      switch (efeito.tipo) {
        case 'abriu':
          // Abriu no meio de "dar as cartas": as costas que ainda voavam chegam na hora (o leque é dela).
          for (const vaga of vagas.current) vaga?.getAnimations({ subtree: true }).forEach((a) => a.id === ID_DE_DAR && a.finish());
          if (novo.fase !== 'fechada') comecarPA(novo, dedo);
          return;
        case 'fechou':
          parar.current?.();
          parar.current = null;
          return;
        case 'jogou': {
          const carta = agora.cartas[efeito.indice];
          if (carta) agora.aoJogar(carta, efeito.coberta, dedo.x === 0 && dedo.y === 0 ? null : dedo);
          return;
        }
        case 'recusou':
          agora.aoRecusar();
          return;
        case 'mirou':
          // O "tic" de papel a cada troca da mira (S0, só aqui). Na mão de ferro também: escolher é igual.
          tocarSom('tic');
          return;
        default:
          // 'levou', 'desistiu': mudos (o dedo já sente).
          return;
      }
    },
    [comecarPA],
  );

  const processar = useCallback(
    (evento: EventoDoGesto): Gesto => {
      // Sem conexão, a mão não abre (nada do que ela fizesse chegaria à sala).
      if (evento.tipo === 'apertar' && ultimas.current.travada) return atual.current;
      if (evento.tipo === 'apertar' && atual.current.fase === 'fechada') medidas.current = medir();
      const m = medidas.current;
      if (!m) return atual.current;
      const agora = ultimas.current;
      m.podeJogar = agora.podeJogar;
      m.coberta = agora.podeCobrir ? (m.coberta ?? retangulo(palco.coberta.current)) : null;
      const passo = avancar(atual.current, evento, m);
      if (passo.gesto === atual.current) return passo.gesto;
      atual.current = passo.gesto;
      setGesto(passo.gesto);
      const dedo = evento.tipo === 'cancelar' ? { x: 0, y: 0 } : { x: evento.x, y: evento.y };
      for (const efeito of passo.efeitos) aplicar(efeito, passo.gesto, dedo);
      return passo.gesto;
    },
    [medir, aplicar, palco],
  );

  // A mão mudou (mão nova, ou a carta otimista voltou para a mão porque a sala recusou ou não
  // respondeu), a tela saiu, a aba sumiu: fecha sem jogar. Com a mão aberta, o leque e a mira são
  // das cartas de quando abriu: com uma carta a mais, a que está na mira seria outra (e a nova
  // ficaria de face no lugar dela, fora do leque). Antes de pintar, para não aparecer assim.
  const assinatura = cartas.map((c) => c.indice).join(',');
  useLayoutEffect(() => {
    processar({ tipo: 'cancelar' });
  }, [chave, assinatura, processar]);
  // Caiu a conexão com a mão aberta: fecha sem jogar.
  useLayoutEffect(() => {
    if (travada) processar({ tipo: 'cancelar' });
  }, [travada, processar]);
  useEffect(() => {
    const cancelar = () => processar({ tipo: 'cancelar' });
    const sumiu = () => {
      if (document.visibilityState === 'hidden') cancelar();
    };
    window.addEventListener('blur', cancelar);
    document.addEventListener('visibilitychange', sumiu);
    return () => {
      window.removeEventListener('blur', cancelar);
      document.removeEventListener('visibilitychange', sumiu);
      parar.current?.();
      parar.current = null;
    };
  }, [processar]);

  // Mão de onze: trocar entre a minha mão e a do parceiro com a mão aberta não fecha o leque. Indo
  // para a dele, o PA apaga na hora; voltando para a minha, o PA toca de novo (o curto, pela memória).
  const antesAlheia = useRef(alheia);
  useEffect(() => {
    if (antesAlheia.current === alheia) return;
    antesAlheia.current = alheia;
    const g = atual.current;
    parar.current?.();
    parar.current = null;
    if (!alheia && g.fase !== 'fechada') comecarPA(g, g.ponto);
  }, [alheia, comecarPA]);

  // Com a mão aberta, o "voltar" do celular não faz nada (o dedo está na tela, [7]).
  useFechaNoVoltar(gesto.fase !== 'fechada', () => undefined);

  // A mesa e a linha da vez acompanham o gesto.
  const aberta = gesto.fase !== 'fechada';
  const levando = gesto.fase === 'levando' ? gesto.sobre : null;
  const cabe = gesto.fase === 'fechada' ? true : gesto.cabe;
  const rotuloAgora = rotuloDoSoltar(gesto, areaDoSoltar.current, medidas.current?.larguraDaCarta ?? largura);
  const { aoMudar } = props;
  useEffect(() => {
    aoMudar({ aberta, levando, cabe, rotuloDoSoltar: rotuloAgora });
  }, [aoMudar, aberta, levando, cabe, rotuloAgora]);
  useEffect(() => () => aoMudar(MAO_FECHADA), [aoMudar]);

  const aoApertar = (ev: PointerEvent<HTMLDivElement>) => {
    const primario = ev.isPrimary && (ev.pointerType !== 'mouse' || ev.button === 0);
    const novo = processar({ tipo: 'apertar', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY, primario });
    if (novo.fase === 'fechada' || novo.dedo !== ev.pointerId) return;
    ev.preventDefault();
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      // o ponteiro já saiu: o pointerup vem mesmo assim
    }
  };
  const aoMover = (ev: PointerEvent<HTMLDivElement>) => {
    if (atual.current.fase === 'fechada') return;
    const novo = processar({ tipo: 'mover', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY });
    if (novo.fase !== 'fechada' && novo.dedo === ev.pointerId) parar.current?.dedo(ev.clientX, ev.clientY);
  };
  const aoSoltar = (ev: PointerEvent<HTMLDivElement>) => {
    processar({ tipo: 'soltar', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY });
  };
  const aoPerder = (ev: PointerEvent<HTMLDivElement>) => {
    const g = atual.current;
    if (g.fase !== 'fechada' && g.dedo === ev.pointerId) processar({ tipo: 'cancelar' });
  };
  // No teclado: Espaço ou Enter seguram para ver (sem jogar: para isso, "Mostrar a mão sem segurar").
  const TECLADO = -1;
  const meioDaArea = () => {
    const r = area.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
  };
  const teclaDesce = (ev: KeyboardEvent<HTMLDivElement>) => {
    if ((ev.key !== ' ' && ev.key !== 'Enter') || ev.repeat) return;
    ev.preventDefault();
    const { x, y } = meioDaArea();
    processar({ tipo: 'apertar', dedo: TECLADO, x, y, primario: true });
  };
  const teclaSobe = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    const g = atual.current;
    if (g.fase !== 'fechada' && g.dedo === TECLADO) processar({ tipo: 'soltar', dedo: TECLADO, x: g.ponto.x, y: g.ponto.y });
  };

  const classes = ['tc-mao', 'tc-mao--minha'];
  if (aberta) classes.push('tc-mao--aberta');
  if (suaVez && !aberta) classes.push('tc-mao--sua');
  if (reduzido) classes.push('tc-mao--reduzido');
  if (travada) classes.push('tc-mao--travada');

  return (
    <div className={classes.join(' ')} ref={area} style={{ '--tc-carta-mao': `${largura}px` } as CSSProperties}>
      {cartas.map((c, i) => {
        const classesDaVaga = ['tc-vaga'];
        if (aberta && gesto.mira === i) classesDaVaga.push(gesto.fase === 'levando' ? 'tc-vaga--levada' : 'tc-vaga--mira');
        return (
          <div
            // A mão do parceiro monta vagas novas: nada do PA da minha fica nelas.
            key={`${alheia ? 'p' : 'm'}${c.indice}`}
            className={classesDaVaga.join(' ')}
            ref={(el) => {
              vagas.current[i] = el;
            }}
            style={{ transform: transformDaVaga(gesto, i) }}
          >
            <CartaNaMao
              carta={c.carta}
              forca={c.carta === 'virada' ? 0 : forcaNaMao(c.carta, vira)}
              aberta={aberta && !ferro}
              largura={largura}
              estilo={estilo}
              reduzido={reduzido}
              parada={alheia}
            />
          </div>
        );
      })}
      {rotulo && gesto.fase !== 'fechada' && <RotuloDoLeque gesto={gesto} origem={origem.current} texto={rotulo} />}
      {dica && cartas.length > 0 && (
        <span className="tc-mao-dica" aria-hidden="true">
          {TEXTO_SEGURE_PARA_VER}
        </span>
      )}
      {cartas.length > 0 && (
        <div
          className="tc-mao-toque"
          role="button"
          tabIndex={0}
          aria-label={rotuloDaArea ?? textoDaMao(cartas.length)}
          aria-pressed={aberta}
          aria-disabled={travada || undefined}
          onPointerDown={aoApertar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoPerder}
          onLostPointerCapture={aoPerder}
          onContextMenu={(ev) => ev.preventDefault()}
          onKeyDown={teclaDesce}
          onKeyUp={teclaSobe}
          onBlur={() => {
            if (atual.current.fase !== 'fechada' && atual.current.dedo === TECLADO) processar({ tipo: 'cancelar' });
          }}
        />
      )}
    </div>
  );
});

/** O rótulo acima do leque aberto ([11]): centrado nele, logo acima da carta da mira erguida. */
function RotuloDoLeque({ gesto, origem, texto }: { gesto: GestoAberto; origem: { x: number; y: number }; texto: string }) {
  const primeira = gesto.leque[0];
  const ultima = gesto.leque[gesto.leque.length - 1];
  if (!primeira || !ultima) return null;
  const x = (primeira.x + ultima.x) / 2 - origem.x;
  const y = primeira.y - gesto.altura / 2 - ERGUE_DA_MIRA - origem.y;
  return (
    <span className="tc-mao-rotulo" style={{ left: `${x}px`, top: `${y}px` }} aria-hidden="true">
      {texto}
    </span>
  );
}
