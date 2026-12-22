/**
 * A mão à vista, com "Mostrar a mão sem segurar" (design [18] e 6; plano da Fase 5, etapa 12): as
 * cartas de face o tempo todo (na mão de ferro, de costas); **tocar levanta** a carta, com **Jogar** e,
 * na 2ª e 3ª vazas, **Coberta** ao lado; **tocar de novo** joga, e **deslizar para cima** joga direto.
 * Quem decide é a máquina pura de maoSemSegurar.ts; aqui ficam os botões, os ponteiros e as medidas.
 *
 * - **Leitor de tela e teclado:** cada carta é um botão com o nome dela ("Rei de paus, manilha, zap";
 *   na de ferro, "Carta 2 de 3, virada"), pressionado quando levantada; logo depois dela vêm as ações
 *   "Jogar rei de paus" e "Jogar coberta: rei de paus". O toque, o Enter e o clique do TalkBack chegam
 *   todos pelo `click` (um caminho só); a tecla segurada não repete (não joga sozinha). Esc e o
 *   "voltar" do celular baixam a carta levantada.
 * - **Manilhas:** o estado parado do estilo da Config (sem PA: a mão não "abre", está sempre aberta).
 * - **Mão de onze** (`alheia`): as cartas do parceiro, à vista e sem ação.
 * - **Sem conexão** (`travada`): dá para levantar e olhar, mas nada joga (a máquina recebe
 *   `podeJogar` falso).
 */
import { Fragment, memo, useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { CartaDaMinhaMao } from '../consultas';
import { useFechaNoVoltar } from '../contexto';
import { larguraDaCartaNaMao, type Ponto } from '../gestoDaMao';
import { MAO_BAIXADA, avancarMaoAVista, type EventoDaMaoAVista, type MaoAVista } from '../maoSemSegurar';
import { forcaNaMao, type EstiloDasManilhas } from '../manilhas/roteiro';
import type { Carta } from '../motor/cartas';
import { tocarSom } from '../som';
import { TEXTO_JOGAR_A_CARTA, TEXTO_JOGAR_COBERTA, faladoDeJogar, nomeDaCarta, textoDaCartaVirada, textoDaMaoAVista } from '../textos';
import { CartaNaMao } from './manilhas/CartaNaMao';
import { MAO_FECHADA, useLarguraDaJanela, type ResumoDoGesto } from './Mao';

/** Depois de deslizar, o clique que o navegador ainda manda não conta (ms). */
const CLIQUE_DEPOIS_DO_DESLIZAR_MS = 600;
/** Meia largura das ações ao lado da carta (px): elas não passam da borda da mão. */
const MEIA_LARGURA_DAS_ACOES = 88;

export interface PropsDaMaoSemSegurar {
  cartas: readonly CartaDaMinhaMao[];
  vira: Carta;
  /** Mão de ferro: de costas (escolhe-se às cegas). */
  ferro: boolean;
  /** O que identifica a mão dada: mudou, a carta levantada baixa. */
  chave: string;
  podeJogar: boolean;
  podeCobrir: boolean;
  /** Minha vez: as cartas ganham o brilho suave ([6]). */
  suaVez: boolean;
  estilo: EstiloDasManilhas;
  reduzido: boolean;
  aoMudar: (resumo: ResumoDoGesto) => void;
  /** `de`: de onde a carta voa para a mesa (o dedo, ou o meio da carta). */
  aoJogar: (carta: CartaDaMinhaMao, coberta: boolean, de: Ponto | null) => void;
  /** Tentou jogar sem poder (a linha da vez diz por quê). */
  aoRecusar: () => void;
  /** As cartas à vista são do parceiro (decisão da mão de onze): sem ação. */
  alheia?: boolean;
  /** O rótulo da mão para o leitor de tela; sem ele, "Sua mão: 3 cartas.". */
  rotuloDaArea?: string;
  /** Sem conexão: nada joga. */
  travada?: boolean;
}

export const MaoSemSegurar = memo(function MaoSemSegurar(props: PropsDaMaoSemSegurar) {
  const { cartas, vira, ferro, chave, podeJogar, podeCobrir, suaVez, estilo, reduzido, alheia = false, rotuloDaArea, travada = false } = props;
  const largura = larguraDaCartaNaMao(useLarguraDaJanela());
  const [mao, setMao] = useState<MaoAVista>(MAO_BAIXADA);
  const atual = useRef<MaoAVista>(MAO_BAIXADA);
  const vagas = useRef(new Map<number, HTMLButtonElement | null>());
  const engolirCliqueAte = useRef(-Infinity);

  // O que muda a cada visão chega aos ouvintes pela referência.
  const ultimas = useRef(props);
  useLayoutEffect(() => {
    ultimas.current = props;
  });

  /** O meio da carta na tela (px da página): de onde ela voa quando sai pelo toque ou pelo Jogar. */
  const meioDaCarta = (indice: number): Ponto | null => {
    const r = vagas.current.get(indice)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };

  const processar = useCallback((evento: EventoDaMaoAVista, dedo: Ponto | null = null) => {
    const p = ultimas.current;
    const livre = !p.travada && !p.alheia;
    const passo = avancarMaoAVista(atual.current, evento, {
      podeJogar: livre && p.podeJogar,
      podeCobrir: livre && p.podeCobrir,
      cartas: p.alheia ? [] : p.cartas.map((c) => c.indice),
    });
    if (passo.mao !== atual.current) {
      atual.current = passo.mao;
      setMao(passo.mao);
    }
    for (const efeito of passo.efeitos) {
      switch (efeito.tipo) {
        case 'levantou':
          // O "tic" de papel, como a troca da mira no gesto de segurar (5.6).
          tocarSom('tic');
          break;
        case 'jogou': {
          const carta = p.cartas.find((c) => c.indice === efeito.carta);
          if (carta) p.aoJogar(carta, efeito.coberta, dedo ?? meioDaCarta(efeito.carta));
          break;
        }
        case 'recusou':
          p.aoRecusar();
          break;
        case 'deslizou':
          engolirCliqueAte.current = performance.now() + CLIQUE_DEPOIS_DO_DESLIZAR_MS;
          break;
        default:
          break;
      }
    }
  }, []);

  // A mão mudou (a jogada saiu, a carta otimista voltou): a levantada que não está mais nela baixa.
  // Mão nova, ou a troca para as cartas do parceiro: baixa de vez.
  const assinatura = cartas.map((c) => c.indice).join(',');
  useLayoutEffect(() => {
    processar({ tipo: 'conferir' });
  }, [assinatura, processar]);
  useLayoutEffect(() => {
    processar({ tipo: 'baixar' });
  }, [chave, alheia, processar]);
  // Esc e o "voltar" do celular baixam a carta levantada (antes de abrir o menu).
  useFechaNoVoltar(mao.levantada !== null, () => processar({ tipo: 'baixar' }));

  // A mesa e a linha da vez acompanham: com uma carta levantada, a mão conta como "aberta" (na de
  // ferro, a linha diz "Ninguém vê. Escolha uma.").
  const levantada = mao.levantada;
  const { aoMudar } = props;
  useLayoutEffect(() => {
    aoMudar(levantada === null ? MAO_FECHADA : { ...MAO_FECHADA, aberta: true });
  }, [aoMudar, levantada]);
  useLayoutEffect(() => () => aoMudar(MAO_FECHADA), [aoMudar]);

  // As ações ficam embaixo da carta levantada, sem passar da borda da mão.
  const [meio, setMeio] = useState<number | null>(null);
  useLayoutEffect(() => {
    const vaga = levantada === null ? null : vagas.current.get(levantada);
    setMeio(vaga ? vaga.offsetLeft + vaga.offsetWidth / 2 : null);
  }, [levantada, assinatura, largura]);

  const classes = ['tc-mao', 'tc-mao--minha', 'tc-mao--a-vista'];
  if (suaVez) classes.push('tc-mao--sua');
  if (reduzido) classes.push('tc-mao--reduzido');
  if (travada) classes.push('tc-mao--travada');
  const nomeDaCartaNaMao = (c: CartaDaMinhaMao, i: number) => (c.carta === 'virada' ? textoDaCartaVirada(i + 1, cartas.length) : nomeDaCarta(c.carta, forcaNaMao(c.carta, vira) > 0));

  return (
    <div
      className={classes.join(' ')}
      style={{ '--tc-carta-mao': `${largura}px` } as CSSProperties}
      role="group"
      aria-label={rotuloDaArea ?? textoDaMaoAVista(cartas.length)}
      // A tecla segurada não joga: o Enter que se repete viraria um clique atrás do outro (levanta, joga e
      // levanta a próxima), como na confirmação dos gritos.
      onKeyDown={(ev) => {
        if (ev.repeat && (ev.key === 'Enter' || ev.key === ' ')) ev.preventDefault();
      }}
    >
      {cartas.map((c, i) => {
        const forca = c.carta === 'virada' ? 0 : forcaNaMao(c.carta, vira);
        const nome = nomeDaCartaNaMao(c, i);
        const desenho = <CartaNaMao carta={c.carta} forca={forca} aberta={!ferro} largura={largura} estilo={estilo} reduzido={reduzido} parada rotulo={null} />;
        if (alheia) {
          return (
            <div key={`p${c.indice}`} className="tc-vaga tc-vaga--a-vista" role="img" aria-label={nome}>
              {desenho}
            </div>
          );
        }
        const ehALevantada = levantada === c.indice;
        return (
          <Fragment key={`m${c.indice}`}>
            <button
              type="button"
              className={`tc-vaga tc-vaga--a-vista${ehALevantada ? ' tc-vaga--levantada' : ''}`}
              ref={(el) => {
                vagas.current.set(c.indice, el);
              }}
              aria-label={nome}
              aria-pressed={ehALevantada}
              onPointerDown={(ev) => {
                const primario = ev.isPrimary && (ev.pointerType !== 'mouse' || ev.button === 0);
                processar({ tipo: 'apertar', dedo: ev.pointerId, carta: c.indice, x: ev.clientX, y: ev.clientY, primario });
                if (!primario) return;
                try {
                  ev.currentTarget.setPointerCapture(ev.pointerId);
                } catch {
                  // sem captura, o pointerup vem mesmo assim
                }
              }}
              onPointerUp={(ev) => processar({ tipo: 'soltar', dedo: ev.pointerId, x: ev.clientX, y: ev.clientY }, { x: ev.clientX, y: ev.clientY })}
              onPointerCancel={() => processar({ tipo: 'cancelar' })}
              onClick={(ev) => {
                // O clique que vem depois de deslizar não conta (o do teclado e o do leitor de tela, sim).
                if (ev.detail !== 0 && performance.now() < engolirCliqueAte.current) return;
                processar({ tipo: 'tocar', carta: c.indice });
              }}
              onContextMenu={(ev) => ev.preventDefault()}
            >
              {desenho}
            </button>
            {ehALevantada && (
              <span
                className="tc-mao-acoes"
                style={{ left: meio === null ? '50%' : `clamp(${MEIA_LARGURA_DAS_ACOES}px, ${meio}px, calc(100% - ${MEIA_LARGURA_DAS_ACOES}px))` }}
              >
                <button
                  type="button"
                  className={`tc-botao tc-botao--pequeno tc-botao--principal${podeJogar && !travada ? '' : ' tc-mao-acao--apagada'}`}
                  aria-label={faladoDeJogar(nome, false)}
                  aria-disabled={!podeJogar || travada || undefined}
                  onClick={() => processar({ tipo: 'jogar', coberta: false })}
                >
                  {TEXTO_JOGAR_A_CARTA}
                </button>
                {podeCobrir && !travada && (
                  <button type="button" className="tc-botao tc-botao--pequeno tc-mao-acao--coberta" aria-label={faladoDeJogar(nome, true)} onClick={() => processar({ tipo: 'jogar', coberta: true })}>
                    {TEXTO_JOGAR_COBERTA}
                  </button>
                )}
              </span>
            )}
          </Fragment>
        );
      })}
    </div>
  );
});
