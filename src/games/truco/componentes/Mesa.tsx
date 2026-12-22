/**
 * A mesa ([5] e [6]): o tampo de feltro (ou madeira) com o parceiro em cima e os adversários dos
 * lados (para quem assiste, a azul embaixo), cada um com as costas das cartas que ainda tem; as
 * cartas da vaza em cruz, cada uma em frente a quem jogou, com o anel da dupla por fora (a que está
 * ganhando fica por cima); a vira à esquerda do centro, com o chip "Manilha: K"; os marcadores das
 * 3 vazas; e o selo "N assistindo" no canto de cima à direita. A plaquinha de baixo fica na barra
 * do polegar (Partida.tsx).
 *
 * Etapa 6: tocar na vira abre o balão das manilhas; segurar os marcadores mostra a vaza mais perto
 * do dedo; com uma carta levada, a mesa acende "Solte para jogar" e, na 2ª e 3ª vazas, a área
 * "Coberta" à direita; a minha carta pousa na hora (otimista) e a vaza que fechou fica um instante
 * com a vencedora em destaque.
 *
 * Etapa 7: com um pedido esperando resposta, a faixa "TRUCO! · Ana · vale 3 se aceitarem" no alto
 * da mesa (o carimbo do grito encolhe para ela, Carimbo.tsx); o parceiro, os lados, o selo e as
 * cartas descem a altura dela, e nada fica embaixo.
 *
 * Etapa 8: o que a partida põe por cima da mesa vem em `children` (o "Ver as de Bia" da decisão da
 * mão de onze, à direita, embaixo do adversário: a mesa ainda está vazia e o leque não chega lá).
 *
 * Etapa 9 ([14], [15]): quem assiste, segurando a área de baixo (`maosAVista`), vê as mãos de face
 * embaixo de cada plaquinha, em miniatura (48 px), com as manilhas no estado parado (nunca o PA,
 * que é só do dono), e as cobertas da mesa de face, marcadas "coberta"; soltar esconde.
 *
 * Etapa 10 ([16]): tocar na plaquinha de quem está sentado abre a roda dos arremessos (com o "Pedir
 * o lugar" de quem assiste); a minha, a fileira de carinhas. Quem abre é a partida
 * (`aoTocarNaPlaquinha`); cada plaquinha leva o `data-lugar`, que a camada dos arremessos mede.
 *
 * Etapa 11 (5.3): a carta jogada voa do lugar de quem jogou (a minha, do dedo que a soltou) até a
 * frente dele, com um giro de até ±6° igual em todos os celulares, e bate (a manilha dá o tapa, o
 * zap solta a onda de ar, manilha em cima de manilha trombam; a carta comum dos outros soa a 60%);
 * quem chega muito atrasado vê a carta já pousada. Cada carta leva a vaza (`data-vaza`) e o lugar
 * de quem jogou (`data-jogou`), que os efeitos da vaza procuram (EfeitosDaMesa). O estado parado
 * das manilhas é o do estilo da Config; o nome da plaquinha troca com um giro quando outra pessoa
 * senta no lugar; e o "Solte para jogar" desce para logo acima do leque quando a carta levada
 * cobre o alto da área.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import {
  COR_DA_DUPLA,
  ehManilha,
  faixaDoPedido,
  lugarNaPosicao,
  marcadoresDasVazas,
  nomeDe,
  nomesDaDupla,
  postoDaManilha,
  tituloDaVaza,
  vazaMaisPerto,
  type CartaNaMesa,
  type FaixaDoPedido,
  type Posicao,
} from '../consultas';
import { useFechaNoVoltar, useTruco } from '../contexto';
import { trocarNome, voarCarta } from '../efeitos';
import type { Alvo, Ponto } from '../gestoDaMao';
import type { EstiloDasManilhas } from '../manilhas/roteiro';
import { naipeDe, postoDe, type Carta as CartaDoBaralho } from '../motor/cartas';
import { duplaDe } from '../motor/placar';
import { batidaDaCarta, giroDoVoo, volumeDaBatida, vooDaCarta } from '../roteiro';
import { tocarSom } from '../som';
import type { JogadaVisivel } from '../tipos';
import {
  LETRAS_NA_TELA_PEQUENA,
  ORDEM_DAS_MANILHAS,
  TEXTO_COBERTA,
  TEXTO_DICA_DA_COBERTA,
  TEXTO_MARCA_COBERTA,
  TEXTO_SOLTE_PARA_JOGAR,
  TEXTO_TOQUE_PARA_CARINHA,
  TEXTO_TOQUE_PARA_JOGAR,
  faladoDoSelo,
  nomeDaCarta,
  textoDaVira,
  textoQuemAssiste,
  textoValeSeAceitarem,
} from '../textos';
import { NaipeDesenhado, useBalao } from './Balao';
import { Carta } from './Carta';
import { Forma } from './Forma';
import { Plaquinha } from './Plaquinha';
import { SeloAssistindo } from './SeloAssistindo';

/** A largura das cartas de face embaixo das plaquinhas, para quem assiste segurando ([15]). */
const LARGURA_DA_MAO_A_VISTA = 48;

/**
 * A plaquinha de um lugar na mesa: vez, mão, fora e as costas. `aVista`: as cartas de face, no
 * lugar das costas (quem assiste segurando, [15]). Na partida, com `aoTocar`, tocar na plaquinha de
 * quem está sentado abre a roda dos arremessos (a minha, a fileira de carinhas, [16]); `aberta`: a
 * roda dela (na minha, a fileira) está aberta (`aria-expanded`; o contorno só na roda de outro).
 */
export function PlaquinhaDoLugar({
  lugar,
  className,
  aVista = null,
  aoTocar,
  aberta = false,
}: {
  lugar: number;
  className?: string;
  aVista?: readonly CartaDoBaralho[] | null;
  aoTocar?: (lugar: number) => void;
  aberta?: boolean;
}) {
  const { visao, jogadores, telaPequena, preferencias } = useTruco();
  const { id, ausente } = visao.lugares[lugar];
  const dupla = duplaDe(lugar);
  const mao = visao.mao;
  const nome = nomeDe(id, jogadores);
  const restantes = mao?.restantes[lugar] ?? 0;
  const vez = mao !== null && mao.fim === null && mao.pedido === null && mao.decisaoOnze === null && visao.esperando.length === 0 && mao.vez === lugar;
  const eMao = mao !== null && visao.maoInicial === lugar;
  const tocavel = aoTocar !== undefined && id !== null && visao.fase === 'partida';
  const partes = [nome || 'Lugar vago'];
  if (id !== null && id === visao.eu) partes.push('você');
  if (eMao) partes.push('é o mão');
  if (vez) partes.push('é a vez');
  if (ausente) partes.push('fora da sala');
  const vendo = aVista !== null && aVista.length > 0 && mao !== null;
  // As cartas à vista vão no rótulo: dentro do botão, o leitor de tela lê só o rótulo (a fileira de
  // miniaturas não seria lida). Ponto e vírgula entre elas, como na fileira.
  if (vendo) partes.push(`cartas: ${aVista.map((c) => nomeDaCarta(c, ehManilha(c, mao.vira))).join('; ')}`);
  else if (mao) partes.push(restantes === 1 ? '1 carta' : `${restantes} cartas`);
  if (tocavel) partes.push(id === visao.eu ? TEXTO_TOQUE_PARA_CARINHA : TEXTO_TOQUE_PARA_JOGAR);
  const propria = id !== null && id === visao.eu;
  // Com as mãos à vista, a plaquinha fica por cima da camada dos arremessos (truco.css): nada voa por
  // cima das cartas de face.
  const classes = [className, vendo && 'tc-plaquinha--com-maos'].filter(Boolean).join(' ');
  return (
    <Plaquinha
      nome={nome}
      dupla={dupla}
      vez={vez}
      mao={eMao}
      fora={ausente}
      costas={propria ? 0 : vendo ? 0 : restantes}
      pequena={telaPequena}
      rotulo={partes.join(', ')}
      className={classes || undefined}
      lugar={lugar}
      onClick={tocavel ? () => aoTocar(lugar) : undefined}
      selecionada={tocavel && aberta && !propria}
      expandida={tocavel ? aberta : undefined}
    >
      {vendo && <MaoAVista cartas={aVista} vira={mao.vira} estilo={preferencias.manilhas} />}
    </Plaquinha>
  );
}

/** As cartas de um lugar de face, em miniatura, para quem assiste segurando: as manilhas no estado parado (do estilo da Config), sem PA. */
function MaoAVista({ cartas, vira, estilo }: { cartas: readonly CartaDoBaralho[]; vira: CartaDoBaralho; estilo: EstiloDasManilhas }) {
  // O zap parado do Naipe vivo tem as chamas por cima da carta: a fileira desce um pouco para elas
  // não cobrirem o nome da plaquinha (o da Carta rara não sai da carta).
  const chamas = estilo === 'naipe-vivo' && cartas.some((c) => ehManilha(c, vira) && naipeDe(c) === 'p');
  return (
    // O leitor de tela lê as cartas no rótulo da plaquinha (`PlaquinhaDoLugar`), uma vez só.
    <span className={`tc-mao-a-vista${chamas ? ' tc-mao-a-vista--chamas' : ''}`} aria-hidden="true">
      {cartas.map((c) => (
        <Carta key={c} carta={c} manilha={ehManilha(c, vira)} estiloDaManilha={estilo} largura={LARGURA_DA_MAO_A_VISTA} rotulo={null} />
      ))}
    </span>
  );
}

const LUGARES_EM_VOLTA: readonly Exclude<Posicao, 'baixo'>[] = ['cima', 'esquerda', 'direita'];

/** O leve giro da carta jogada, pelo lugar de quem jogou: o mesmo em todos os celulares ([6]). */
const GIRO_DO_LUGAR: readonly number[] = [2, -7, 4, 7];

export interface PropsDaMesa {
  /** As cartas que a mesa mostra agora (`vazaNaMesa`); `fechada`: a vaza acabou de fechar; `vaza`: qual é. */
  naMesa: { cartas: readonly CartaNaMesa[]; fechada: boolean; vaza: number };
  /** Onde o dedo soltou a minha carta pendente (px da página): o voo dela sai dali. */
  soltouEm?: Ponto | null;
  /** A carta levada cobre o alto da área de soltar: o "Solte para jogar" desce para esta altura (px do alto da área). */
  rotuloDoSoltar?: number | null;
  reduzido?: boolean;
  /** Com uma carta levada, onde o dedo está (null sem carta levada). */
  levando: Alvo | null;
  /** A área "Coberta" existe agora (2ª e 3ª vazas, na minha vez). */
  coberta: boolean;
  /** A dica da primeira vez, ao lado da Coberta. */
  dicaDaCoberta: boolean;
  /** O que a mão mede: a mesa, o lugar da carta à minha frente e a área "Coberta". */
  refs: { mesa: RefObject<HTMLDivElement | null>; teto: RefObject<HTMLDivElement | null>; coberta: RefObject<HTMLDivElement | null> };
  /** O que a partida põe por cima da mesa (o botão de trocar de mão da mão de onze). */
  children?: ReactNode;
  /** Quem assiste está segurando: as mãos de face, por lugar (null, de costas). */
  maosAVista?: readonly (readonly CartaDoBaralho[])[] | null;
  /** Tocar na plaquinha de quem está sentado ([16]): a partida abre a roda. */
  aoTocarNaPlaquinha?: (lugar: number) => void;
  /** O lugar da plaquinha com a roda aberta. */
  plaquinhaAberta?: number | null;
}

export function Mesa({
  naMesa,
  soltouEm = null,
  rotuloDoSoltar = null,
  reduzido = false,
  levando,
  coberta,
  dicaDaCoberta,
  refs,
  children,
  maosAVista = null,
  aoTocarNaPlaquinha,
  plaquinhaAberta = null,
}: PropsDaMesa) {
  const { visao, jogadores, telaPequena, preferencias } = useTruco();
  // Outra pessoa sentou num lugar em volta (sentar no lugar de quem caiu, a volta, [14]): o nome da
  // plaquinha troca com um giro. Quando eu é que mudo de lugar, a mesa toda gira: nada.
  const lados = useRef<Partial<Record<Posicao, HTMLDivElement | null>>>({});
  const antes = useRef<{ ids: (string | null)[]; meu: number | null } | null>(null);
  useLayoutEffect(() => {
    const ids = visao.lugares.map((l) => l.id);
    const anterior = antes.current;
    antes.current = { ids, meu: visao.meuLugar };
    if (!anterior || anterior.meu !== visao.meuLugar || visao.fase !== 'partida') return;
    for (const posicao of LUGARES_EM_VOLTA) {
      const lugar = lugarNaPosicao(posicao, visao.meuLugar);
      if (anterior.ids[lugar] !== null && ids[lugar] !== null && anterior.ids[lugar] !== ids[lugar]) trocarNome(lados.current[posicao]?.querySelector('.tc-plaquinha-nome') ?? null, reduzido);
    }
  });
  const [balaoAberto, setBalaoAberto] = useState(false);
  const assistindo = visao.assistindo;
  // Sem ninguém assistindo, o selo some e o balão fecha de vez (não reabre sozinho com o próximo).
  if (balaoAberto && assistindo.length === 0) setBalaoAberto(false);
  useFechaNoVoltar(balaoAberto && assistindo.length > 0, () => setBalaoAberto(false));
  const mao = visao.mao;
  const acesa = levando !== null;
  const faixa = faixaDoPedido(visao, jogadores, telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined);

  return (
    <div className={`tc-mesa${faixa ? ' tc-mesa--com-faixa' : ''}${maosAVista ? ' tc-mesa--vendo-maos' : ''}`} ref={refs.mesa}>
      <div className="tc-mesa-selo">
        <SeloAssistindo
          quantos={assistindo.length}
          curto={telaPequena}
          aoTocar={() => setBalaoAberto((aberto) => !aberto)}
          aberto={balaoAberto}
          falado={faladoDoSelo(assistindo.map((id) => nomeDe(id, jogadores)))}
          balao={textoQuemAssiste(
            assistindo.map((id) => nomeDe(id, jogadores)),
            visao.espectadoresVeemMaos,
          )}
        />
      </div>

      {LUGARES_EM_VOLTA.map((posicao) => {
        const lugar = lugarNaPosicao(posicao, visao.meuLugar);
        return (
          <div
            key={posicao}
            className={`tc-mesa-${posicao}`}
            ref={(el) => {
              lados.current[posicao] = el;
            }}
          >
            <PlaquinhaDoLugar lugar={lugar} aVista={maosAVista?.[lugar] ?? null} aoTocar={aoTocarNaPlaquinha} aberta={plaquinhaAberta === lugar} />
          </div>
        );
      })}

      {mao ? (
        <>
          <div
            className={`tc-zona-soltar${acesa ? ' tc-zona-soltar--acesa' : ''}${levando === 'mesa' ? ' tc-zona-soltar--quente' : ''}${rotuloDoSoltar !== null ? ' tc-zona-soltar--desceu' : ''}`}
            style={rotuloDoSoltar !== null ? ({ '--tc-rotulo-soltar': `${rotuloDoSoltar}px` } as CSSProperties) : undefined}
            aria-hidden="true"
          >
            <span>{TEXTO_SOLTE_PARA_JOGAR}</span>
          </div>
          <div className="tc-mesa-centro" aria-label="Cartas na mesa" role="group">
            {/* O lugar da carta à minha frente, sem carta: a borda de baixo dele é o teto do leque. */}
            <div className="tc-mesa-jogada tc-mesa-jogada--baixo tc-mesa-teto" ref={refs.teto} aria-hidden="true">
              <span className="tc-carta" />
            </div>
            {/* Cada lugar joga uma vez por vaza: a chave não leva a carta. Na mão de ferro, a minha
                otimista vai sem a face (ninguém a conhece) e chega com ela: é a mesma carta, voa uma vez. */}
            {naMesa.cartas.map((j, i) => (
              <CartaJogada
                key={`${visao.numeroDaMao}-${naMesa.vaza}-${j.lugar}`}
                jogada={j}
                antes={naMesa.cartas.slice(0, i)}
                vaza={naMesa.vaza}
                vira={mao.vira}
                venceu={naMesa.fechada && j.ganhando}
                deFace={maosAVista !== null}
                soltouEm={j.pendente ? soltouEm : null}
                estilo={preferencias.manilhas}
                reduzido={reduzido}
              />
            ))}
          </div>
          <Vira />
          <Vazas estilo={preferencias.manilhas} />
          {faixa && <FaixaDoPedidoNaMesa faixa={faixa} />}
          {coberta && (
            <div className={`tc-zona-coberta${acesa ? ' tc-zona-coberta--acesa' : ''}${levando === 'coberta' ? ' tc-zona-coberta--quente' : ''}`} ref={refs.coberta} aria-hidden="true">
              <span>{TEXTO_COBERTA}</span>
            </div>
          )}
          {coberta && acesa && dicaDaCoberta && (
            <p className="tc-dica-coberta" role="status">
              {TEXTO_DICA_DA_COBERTA}
            </p>
          )}
        </>
      ) : (
        <p className="tc-mesa-recado">Fim da partida.</p>
      )}
      {children}
    </div>
  );
}

/** O que a batida da carta (roteiro.ts) vira no voo (efeitos.ts). */
const BATIDA_NO_VOO = { bater: 'comum', coberta: 'coberta', tapa: 'tapa', zap: 'zap', trombada: 'trombada' } as const;

/**
 * O voo da carta jogada (5.3), uma vez, quando ela aparece na mesa: do dedo que a soltou (a minha,
 * otimista) ou da plaquinha de quem jogou (pelo `jogou` da visão: sem ele, ou atrasado demais, a
 * carta já está pousada). Ao pousar, a batida, com o som (a carta comum dos outros a 60%).
 */
function useVooDaCarta(
  voo: RefObject<HTMLDivElement | null>,
  props: { jogada: CartaNaMesa; antes: readonly CartaNaMesa[]; vira: CartaDoBaralho; soltouEm: Ponto | null; reduzido: boolean },
) {
  const { visao, ajusteDoRelogio } = useTruco();
  useLayoutEffect(() => {
    const { jogada: j, antes, vira, soltouEm, reduzido } = props;
    const el = voo.current;
    const tampo = el?.closest('.tc-tampo');
    if (!el || !tampo) return;
    const minha = j.pendente && soltouEm !== null;
    let esperaMs = 0;
    let duracaoMs: number | undefined;
    let comSom = true;
    let seq = visao.seq;
    if (!minha) {
      const evento = [...visao.eventos].reverse().find((e) => e.tipo === 'jogou' && e.lugar === j.lugar);
      if (!evento) return;
      const decisao = vooDaCarta(evento.em, Date.now() + ajusteDoRelogio);
      if (decisao.tipo === 'pular') return;
      esperaMs = decisao.esperaMs;
      duracaoMs = decisao.duracaoMs;
      comSom = decisao.som;
      seq = evento.seq;
    }
    // De onde: o dedo, ou o avatar de quem jogou (sem a plaquinha na tela, o pé da mesa).
    const destino = el.getBoundingClientRect();
    const t = tampo.getBoundingClientRect();
    const avatar = tampo.querySelector(`[data-lugar="${j.lugar}"] .tc-plaquinha-avatar`)?.getBoundingClientRect();
    const origem = minha ? soltouEm : avatar ? { x: avatar.left + avatar.width / 2, y: avatar.top + avatar.height / 2 } : { x: t.left + t.width / 2, y: t.bottom - 40 };
    const dx = origem.x - (destino.left + destino.width / 2);
    const dy = origem.y - (destino.top + destino.height / 2);
    // O lugar da carta já está girado (o giro dela na mesa): o desvio vai para o plano dele.
    const radianos = (-GIRO_DO_LUGAR[j.lugar]! * Math.PI) / 180;
    const desvio = { dx: dx * Math.cos(radianos) - dy * Math.sin(radianos), dy: dx * Math.sin(radianos) + dy * Math.cos(radianos) };
    const anteriores: JogadaVisivel[] = antes.map((a) => ({ lugar: a.lugar, carta: a.carta, coberta: a.coberta }));
    const batida = batidaDaCarta(j.coberta ? null : j.carta, j.coberta, anteriores, vira);
    // Manilha em cima de manilha: a de antes treme junto.
    const deAntes = batida === 'trombada' ? antes.find((a) => !a.coberta && a.carta !== null && ehManilha(a.carta, vira)) : undefined;
    const outra = deAntes ? tampo.querySelector(`.tc-mesa-jogada[data-jogou="${deAntes.lugar}"] .tc-voo`) : null;
    return voarCarta(el, desvio, {
      giro: giroDoVoo(seq),
      esperaMs,
      duracaoMs,
      batida: BATIDA_NO_VOO[batida],
      reduzido,
      outra,
      aoPousar: comSom ? () => tocarSom(batida, { volume: volumeDaBatida(batida, minha || j.lugar === visao.meuLugar) }) : undefined,
    });
    // Uma vez, quando a carta aparece (a chave dela muda com a mão, a vaza e o lugar).
  }, []);
}

/**
 * Uma carta na mesa: em frente a quem jogou, com o anel da dupla; a coberta pousa de costas para
 * todos. `deFace`: quem assiste segurando vê a face da coberta (a visão manda), marcada "coberta".
 * O `.tc-voo` de dentro é o que voa (o lugar já tem o giro dele na mesa).
 */
function CartaJogada({
  jogada: j,
  antes,
  vaza,
  vira,
  venceu,
  deFace,
  soltouEm,
  estilo,
  reduzido,
}: {
  jogada: CartaNaMesa;
  antes: readonly CartaNaMesa[];
  vaza: number;
  vira: CartaDoBaralho;
  venceu: boolean;
  deFace: boolean;
  soltouEm: Ponto | null;
  estilo: EstiloDasManilhas;
  reduzido: boolean;
}) {
  const { visao, jogadores } = useTruco();
  const voo = useRef<HTMLDivElement>(null);
  useVooDaCarta(voo, { jogada: j, antes, vira, soltouEm, reduzido });
  const classes = ['tc-mesa-jogada', `tc-mesa-jogada--${j.posicao}`];
  if (j.ganhando) classes.push('tc-mesa-jogada--ganhando');
  if (venceu) classes.push('tc-mesa-jogada--venceu');
  if (j.pendente) classes.push('tc-mesa-jogada--pendente');
  const nome = nomeDe(visao.lugares[j.lugar]!.id, jogadores);
  const cobertaDeFace = deFace && j.coberta && j.carta !== null;
  const aberta = (!j.coberta || cobertaDeFace) && j.carta !== null;
  // O leitor de tela diz a face da coberta só a quem a vê: quem a jogou e quem assiste segurando (de
  // costas, a visão de quem assiste traz a face, mas ela não está à vista: o vizinho ouviria).
  const faceNoRotulo = j.carta !== null && (cobertaDeFace || j.lugar === visao.meuLugar);
  return (
    <div className={classes.join(' ')} style={{ '--tc-giro': `${GIRO_DO_LUGAR[j.lugar]}deg` } as CSSProperties} data-vaza={vaza} data-jogou={j.lugar}>
      <div className="tc-voo" ref={voo}>
        <Carta
          carta={aberta ? (j.carta as string) : 'virada'}
          dupla={COR_DA_DUPLA[j.dupla]}
          manilha={aberta && !j.coberta && ehManilha(j.carta!, vira)}
          estiloDaManilha={estilo}
          rotulo={
            aberta && !j.coberta
              ? `${nome}: ${nomeDaCarta(j.carta!, ehManilha(j.carta!, vira))}`
              : `${nome}: carta ${j.coberta ? 'coberta' : 'virada'}${faceNoRotulo ? ` (${nomeDaCarta(j.carta!).toLowerCase()})` : ''}`
          }
        />
        {cobertaDeFace && (
          <span className="tc-marca-coberta" aria-hidden="true">
            {TEXTO_MARCA_COBERTA}
          </span>
        )}
      </div>
    </div>
  );
}

/** A vira com o chip "Manilha: K"; tocar abre o balão "Vira J. Manilhas: os K. ♣ Zap > ♥ Copas…". */
function Vira() {
  const { visao } = useTruco();
  const balao = useBalao<HTMLDivElement>();
  const vira = visao.mao!.vira;
  const manilha = postoDaManilha(vira);
  const texto = textoDaVira(postoDe(vira), manilha);
  return (
    <div className="tc-mesa-vira" ref={balao.ref}>
      <button
        type="button"
        className="tc-mesa-vira-botao"
        onClick={balao.alternar}
        aria-expanded={balao.aberto}
        aria-label={`Vira: ${nomeDaCarta(vira).toLowerCase()}. Manilhas: os ${manilha}. Toque para ver a ordem.`}
      >
        <Carta carta={vira} rotulo={null} className="tc-carta--vira" />
        <span className="tc-chip-manilha">Manilha: {manilha}</span>
      </button>
      {balao.aberto && (
        <span className="tc-balao tc-balao--vira" role="status">
          {texto}
          <span className="tc-balao-ordem">
            {ORDEM_DAS_MANILHAS.map((m, i) => (
              <span key={m.naipe}>
                {i > 0 && <span aria-hidden="true"> &gt; </span>}
                <NaipeDesenhado naipe={m.naipe} />
                {m.nome}
              </span>
            ))}
          </span>
        </span>
      )}
    </div>
  );
}

/**
 * As três casinhas das vazas: vazia ·, ganha (a forma da dupla) ou melada =. Um alvo só, de 44 px:
 * segurar mostra as cartas da vaza já jogada mais perto do dedo, enquanto o dedo segura ([6]).
 */
function Vazas({ estilo }: { estilo: EstiloDasManilhas }) {
  const { visao, jogadores, telaPequena } = useTruco();
  const marcas = marcadoresDasVazas(visao);
  const casas = useRef<(HTMLSpanElement | null)[]>([]);
  const dedo = useRef<number | null>(null);
  const [mostrando, setMostrando] = useState<number | null>(null);
  const vaza = mostrando === null ? undefined : visao.mao?.vazas[mostrando];
  const rotulo = marcas.map((m, i) => `${i + 1}ª vaza: ${m === null ? 'não jogada' : m === 'empate' ? 'melou' : nomesDaDupla(visao, jogadores, m)}`).join('; ');

  const escolher = (x: number) => {
    const centros = casas.current.map((c) => {
      const r = c?.getBoundingClientRect();
      return r ? r.left + r.width / 2 : Number.NaN;
    });
    setMostrando(vazaMaisPerto(centros, x, marcas));
  };
  const apertar = (ev: PointerEvent<HTMLDivElement>) => {
    if (!ev.isPrimary || dedo.current !== null) return;
    dedo.current = ev.pointerId;
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      // sem captura, o pointerup vem mesmo assim
    }
    escolher(ev.clientX);
  };
  const soltar = (ev: PointerEvent<HTMLDivElement>) => {
    if (ev.pointerId !== dedo.current) return;
    dedo.current = null;
    setMostrando(null);
  };

  return (
    <div
      className="tc-mesa-vazas"
      role="img"
      aria-label={rotulo}
      onPointerDown={apertar}
      onPointerMove={(ev) => ev.pointerId === dedo.current && escolher(ev.clientX)}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onLostPointerCapture={soltar}
      onContextMenu={(ev) => ev.preventDefault()}
    >
      {marcas.map((m, i) => (
        <span
          key={i}
          className={`tc-vaza${mostrando === i ? ' tc-vaza--mostrando' : ''}`}
          ref={(el) => {
            casas.current[i] = el;
          }}
        >
          {m === null ? '·' : m === 'empate' ? '=' : <Forma dupla={COR_DA_DUPLA[m]} />}
        </span>
      ))}
      {vaza && mostrando !== null && (
        <span className="tc-balao tc-balao--vaza" aria-hidden="true">
          <span className="tc-balao-titulo">{tituloDaVaza(visao, jogadores, mostrando, telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined)}</span>
          <span className="tc-balao-cartas">
            {vaza.jogadas.map((j) => {
              const aberta = !j.coberta && j.carta !== null;
              return (
                <Carta
                  key={j.lugar}
                  carta={aberta ? (j.carta as string) : 'virada'}
                  dupla={COR_DA_DUPLA[duplaDe(j.lugar)]}
                  manilha={aberta && ehManilha(j.carta!, visao.mao!.vira)}
                  estiloDaManilha={estilo}
                  largura={34}
                  rotulo={null}
                />
              );
            })}
          </span>
        </span>
      )}
    </div>
  );
}

/** A faixa do pedido no alto da mesa, até a resposta ([8]): "TRUCO! · Ana · vale 3 se aceitarem". */
function FaixaDoPedidoNaMesa({ faixa }: { faixa: FaixaDoPedido }) {
  return (
    <p className={`tc-faixa-pedido tc-dupla-${COR_DA_DUPLA[faixa.dupla]}`}>
      <b className="tc-faixa-grito">{faixa.grito}</b>
      <span aria-hidden="true">·</span>
      <span className="tc-faixa-nome">
        <Forma dupla={COR_DA_DUPLA[faixa.dupla]} />
        {faixa.nome}
      </span>
      <span aria-hidden="true">·</span>
      <span className="tc-faixa-vale">{textoValeSeAceitarem(faixa.valor)}</span>
    </p>
  );
}
