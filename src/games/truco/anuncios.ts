/**
 * Os anúncios da mesa (design 2.7, [5], [8] e [10] a [13]; 7.2), puros e testados em Node: dos
 * eventos novos da visão saem os carimbos que entram em todos os celulares e o que o leitor de tela
 * fala (a região aria-live). A etapa 7 traz os gritos (TRUCO! / SEIS! / NOVE! / DOZE!), as
 * respostas (ACEITO! e CORREU) e o carimbo pequeno "Caio é o mão" da 1ª mão da partida; a 8, a
 * abertura da mão de onze e da de ferro (a faixa MÃO DE ONZE / MÃO DE FERRO), a decisão da onze
 * ("Ana e Bia jogam · vale 3", "Bia escolheu jogar.", CORRERAM), o carimbo do fim da mão ("Ana e
 * Bia levaram!" com o "+3"; "Ninguém marca."; "Melou tudo! Dando de novo.") e quem senta pela fila
 * na revanche ("Edu entrou no lugar de Duda"); a 9, os outros avisos de lugar: quem senta no
 * lugar de quem caiu, "Olha quem voltou: Duda!" (do evento, quando devolvem o lugar, e do aviso de
 * volta que a sala manda), "Edu está assistindo", a troca de quem arruma a mesa, a visão das mãos
 * ligada e desligada, a faixa da mesa parada e o pedido de lugar ([14], [15], [19]).
 *
 * **Um evento, uma resposta** (5, regra 4): quem correu já tem o carimbo CORREU / CORRERAM (com
 * quem leva e quanto), e o fim da mão não ganha outro. Os carimbos pequenos da mesma jogada saem
 * um depois do outro (o `em` de cada um anda), iguais em todos os celulares.
 *
 * **Quando** (5.1): o efeito de todos toca em `em + ATRASO_COMUM_MS` no relógio da sala, o mesmo
 * em todos os celulares. Chegou depois do ponto: até `ATRASO_COM_SOM_MS`, já, com som; mais que
 * isso, só a imagem (um grito fora de hora soa como eco); mais de `ATRASO_MAXIMO_MS` (quem
 * reconectou), nada: a mesa aparece pronta.
 *
 * Os nomes dos carimbos são os curtos (`letras`: 6 em 320 px); o leitor de tela lê os inteiros.
 */
import type { Efemero } from '../../core/jogo';
import { AUTOR_DA_SALA, type Jogador } from '../../core/sala/contrato';
import { lugaresDaDupla, nomeCurtoDe, nomeDe, nomeDoLugar } from './consultas';
import { CORRER_DA_ONZE, VALE_NA_ONZE } from './motor/mao';
import { PONTOS_DA_MAO_DE_ONZE, duplaDe, outraDupla, type Dupla } from './motor/placar';
import {
  FALADO_DO_FERRO,
  LETRAS_DO_NOME_CURTO,
  TEXTO_MELOU_TUDO,
  TEXTO_NINGUEM_MARCA,
  TEXTO_QUEM_LEVAR,
  TEXTO_VOCES_DECIDEM,
  faladoDaOnze,
  faladoDoAceito,
  faladoDoCorro,
  faladoDoFimDaMao,
  faladoDoPedido,
  gritoDoValor,
  nomeCurto,
  textoAceitou,
  textoAgoraArruma,
  textoAlguemPodeSentar,
  textoCorreu,
  textoDaDupla,
  textoDarOLugar,
  textoDecidem,
  textoEhOMao,
  textoEncerrou,
  textoEntrouNoLugar,
  textoEscolheu,
  textoEsperandoResponder,
  textoEstaAssistindo,
  textoEstaNoSeuLugar,
  textoJogam,
  textoLevam,
  textoLevaramExclamacao,
  textoOJogoContinua,
  textoPediu,
  textoPodeEncerrar,
  textoQuerOLugar,
  textoVaiContinuar,
  textoVale,
  textoVisaoDasMaos,
  textoVoltou,
  type GritoDoPedido,
} from './textos';
import { ESPERA_PARA_PEDIR_DE_NOVO_MS, TOLERANCIA_DE_SAIDA_MS, type EventoVisivel, type VisaoDoTruco } from './tipos';

/** O efeito de todos toca este tanto depois do `em` do evento, no relógio da sala (5.1). */
export const ATRASO_COMUM_MS = 250;
/** Atrasado até isto depois do ponto: ainda toca o som. */
export const ATRASO_COM_SOM_MS = 600;
/** Atrasado mais que isto depois do ponto (quem reconectou): nada. */
export const ATRASO_MAXIMO_MS = 3_000;

/** O carimbo do fim da mão espera a vencedora da última vaza em destaque (5.2: a vaza aos 450 ms). */
export const FIM_DEPOIS_DA_VAZA_MS = 450;
/** Quanto fica o carimbo pequeno: "Caio é o mão", 1 s ([5]); os avisos de lugar e da onze, 1,6 s (2.7). */
export const AVISO_CURTO_MS = 1_000;
export const AVISO_MS = 1_600;
/** Entre dois carimbos pequenos da mesma jogada (um sai, o outro entra). */
const ENTRE_AVISOS_MS = 200;

export type Anuncio =
  /** O carimbo grande de um grito, com a faixa "ANA PEDIU" na cor da dupla. */
  | { tipo: 'pedido'; grito: GritoDoPedido; lugar: number; dupla: Dupla; faixa: string; falado: string }
  /**
   * ACEITO! ("Vale 3") ou CORREU ("Ana e Bia levam 1"), com a faixa de quem respondeu; CORRERAM é a
   * dupla da mão de onze que correu ([11]), com a faixa de quem decidiu.
   */
  | { tipo: 'resposta'; grito: 'ACEITO!' | 'CORREU' | 'CORRERAM'; lugar: number; dupla: Dupla; faixa: string; linha: string; falado: string }
  /**
   * A abertura da mão de onze e da de ferro (2.7, [11], [12]): a faixa de tinta no alto da mesa, com
   * a luz caindo; embaixo, "Ana e Bia decidem" (na cor da dupla) ou "Quem levar, leva o jogo".
   */
  | { tipo: 'especial'; grito: 'MÃO DE ONZE' | 'MÃO DE FERRO'; dupla: Dupla | null; faixa: string; falado: string }
  /**
   * O carimbo médio do fim da mão ([10]): "Ana e Bia levaram!" com o "+3" grande na cor da dupla;
   * sem vencedor, "Ninguém marca." (na de ferro, "Melou tudo! Dando de novo.").
   */
  | { tipo: 'fim'; texto: string; dupla: Dupla | null; tentos: number | null; falado: string }
  /**
   * O carimbo pequeno no alto da mesa ("Caio é o mão", "Ana e Bia jogam · vale 3", "Edu entrou no
   * lugar de Duda"): aviso, não pico. `dupla`: a forma na cor da dupla, antes do texto; `ms`: quanto
   * fica (sem ele, `AVISO_CURTO_MS`, o do "Caio é o mão").
   */
  | { tipo: 'aviso'; texto: string; falado: string; dupla?: Dupla; ms?: number };

export interface AnuncioDoEvento {
  /** O número do evento (a tela sabe o que já anunciou). */
  n: number;
  /** Quando aconteceu, no relógio da sala. */
  em: number;
  anuncio: Anuncio;
}

/** O pedido que veio antes do evento `n` (a resposta não traz o valor: é o do pedido). */
function pedidoAntes(eventos: readonly EventoVisivel[], n: number): Extract<EventoVisivel, { tipo: 'pediu' }> | undefined {
  let achado: Extract<EventoVisivel, { tipo: 'pediu' }> | undefined;
  for (const e of eventos) if (e.n < n && e.tipo === 'pediu') achado = e;
  return achado;
}

/**
 * Os anúncios dos eventos depois do número `depoisDe`, na ordem. Ficam de fora os eventos que não
 * têm carimbo (ainda) e os que não dá mais para contar direito (a resposta cujo pedido já saiu dos
 * últimos eventos e a mão já acabou).
 */
export function anunciosNovos(visao: VisaoDoTruco, jogadores: readonly Jogador[], depoisDe: number, letras = LETRAS_DO_NOME_CURTO): AnuncioDoEvento[] {
  const inteiro = (lugar: number) => nomeDoLugar(visao, jogadores, lugar) || '?';
  const curto = (lugar: number) => nomeCurto(nomeDoLugar(visao, jogadores, lugar), letras) || '?';
  const dupla = (d: Dupla, nome: (lugar: number) => string) => textoDaDupla(lugaresDaDupla(d).map(nome));
  const ultimoDeu = [...visao.eventos].reverse().find((e) => e.tipo === 'deu');
  const minhaDupla = visao.meuLugar === null ? null : duplaDe(visao.meuLugar);
  const novos: AnuncioDoEvento[] = [];
  for (const e of visao.eventos) {
    if (e.n <= depoisDe) continue;
    const anunciar = (anuncio: Anuncio, atraso = 0) => novos.push({ n: e.n, em: e.em + atraso, anuncio });
    switch (e.tipo) {
      case 'pediu':
        anunciar({
          tipo: 'pedido',
          grito: gritoDoValor(e.valor),
          lugar: e.lugar,
          dupla: duplaDe(e.lugar),
          faixa: textoPediu(curto(e.lugar)),
          falado: faladoDoPedido(inteiro(e.lugar), e.valor),
        });
        break;
      case 'respondeu': {
        if (e.resposta === 'aceito') {
          const valor = pedidoAntes(visao.eventos, e.n)?.valor ?? visao.mao?.valor;
          if (valor === undefined) break;
          anunciar({
            tipo: 'resposta',
            grito: 'ACEITO!',
            lugar: e.lugar,
            dupla: duplaDe(e.lugar),
            faixa: textoAceitou(curto(e.lugar)),
            linha: textoVale(valor),
            falado: faladoDoAceito(inteiro(e.lugar), valor),
          });
          break;
        }
        // Correu: o fim da mão sai junto, na mesma jogada, com quem leva e quantos.
        const fim = visao.eventos.find((f) => f.n > e.n && f.tipo === 'fimDaMao');
        if (fim?.tipo !== 'fimDaMao' || fim.vencedor === null) break;
        anunciar({
          tipo: 'resposta',
          grito: 'CORREU',
          lugar: e.lugar,
          dupla: duplaDe(e.lugar),
          faixa: textoCorreu(curto(e.lugar)),
          linha: textoLevam(dupla(fim.vencedor, curto), fim.tentos),
          falado: faladoDoCorro(inteiro(e.lugar), dupla(fim.vencedor, inteiro), fim.tentos),
        });
        break;
      }
      case 'deu':
        // Só a 1ª mão da partida tem o "Caio é o mão" ([5]); nas seguintes o mão só gira.
        if (e === ultimoDeu && visao.numeroDaMao === 1 && visao.mao !== null) {
          anunciar({ tipo: 'aviso', texto: textoEhOMao(curto(visao.maoInicial)), falado: `${textoEhOMao(inteiro(visao.maoInicial))}.` });
        }
        break;
      case 'onze': {
        // No celular de quem decide, "Vocês decidem"; nos outros, os nomes da dupla.
        const minha = minhaDupla === e.dupla;
        anunciar({
          tipo: 'especial',
          grito: 'MÃO DE ONZE',
          dupla: e.dupla,
          faixa: minha ? TEXTO_VOCES_DECIDEM : textoDecidem(dupla(e.dupla, curto)),
          falado: faladoDaOnze(minha ? null : dupla(e.dupla, inteiro)),
        });
        break;
      }
      case 'ferro':
        anunciar({ tipo: 'especial', grito: 'MÃO DE FERRO', dupla: null, faixa: TEXTO_QUEM_LEVAR, falado: FALADO_DO_FERRO });
        break;
      case 'decidiu': {
        const daDupla = duplaDe(e.lugar);
        if (!e.jogar) {
          // Correu da mão de onze: a outra dupla leva 1 (o fim da mão sai junto e não ganha outro carimbo).
          const leva = outraDupla(daDupla);
          anunciar({
            tipo: 'resposta',
            grito: 'CORRERAM',
            lugar: e.lugar,
            dupla: daDupla,
            faixa: textoCorreu(curto(e.lugar)),
            linha: textoLevam(dupla(leva, curto), CORRER_DA_ONZE),
            falado: faladoDoCorro(inteiro(e.lugar), dupla(leva, inteiro), CORRER_DA_ONZE),
          });
          break;
        }
        // Jogar: o parceiro de quem decidiu fica sabendo quem escolheu; a mesa, que a dupla joga.
        const parceiro = minhaDupla === daDupla && visao.meuLugar !== e.lugar;
        anunciar({
          tipo: 'aviso',
          texto: parceiro ? textoEscolheu(curto(e.lugar), true) : textoJogam(dupla(daDupla, curto), VALE_NA_ONZE),
          falado: `${textoEscolheu(inteiro(e.lugar), true)} ${textoJogam(dupla(daDupla, inteiro), VALE_NA_ONZE)}.`,
          dupla: daDupla,
          ms: AVISO_MS,
        });
        break;
      }
      case 'fimDaMao': {
        // Quem correu (do truco ou da onze) já tem o carimbo dele, com quem leva e quanto.
        const antes = visao.eventos.find((f) => f.n === e.n - 1);
        const correu = (antes?.tipo === 'respondeu' && antes.resposta === 'corro') || (antes?.tipo === 'decidiu' && !antes.jogar);
        if (correu) break;
        if (e.vencedor === null) {
          // Melou nas três. Com 11 a 11 (o empate não marca), era a de ferro: dá de novo, ainda em ferro.
          const ferro = visao.placar[0] === PONTOS_DA_MAO_DE_ONZE && visao.placar[1] === PONTOS_DA_MAO_DE_ONZE;
          const texto = ferro ? TEXTO_MELOU_TUDO : TEXTO_NINGUEM_MARCA;
          anunciar({ tipo: 'fim', texto, dupla: null, tentos: null, falado: texto }, FIM_DEPOIS_DA_VAZA_MS);
          break;
        }
        anunciar(
          {
            tipo: 'fim',
            texto: textoLevaramExclamacao(dupla(e.vencedor, curto)),
            dupla: e.vencedor,
            tentos: e.tentos,
            falado: faladoDoFimDaMao(dupla(e.vencedor, inteiro), e.tentos),
          },
          FIM_DEPOIS_DA_VAZA_MS,
        );
        break;
      }
      case 'sentou': {
        // A fila na revanche ([13]) e o lugar de quem caiu ([14]); "Duda B" não vira "Duda".
        const curtoDe = (id: string) => nomeCurtoDe(id, jogadores, letras);
        const inteiroDe = (id: string) => nomeDe(id, jogadores) || '?';
        if (e.volta) {
          // Devolveram o lugar a quem sentava ali (ou quem estava no lugar dela também caiu).
          anunciar({ tipo: 'aviso', texto: textoVoltou(curtoDe(e.quem)), falado: textoVoltou(inteiroDe(e.quem)), dupla: duplaDe(e.lugar), ms: AVISO_MS });
          break;
        }
        // Quem deu o lugar e voltou pela fila senta nele de novo: "Duda sentou", não "no lugar de Duda".
        const saiu = e.saiu === e.quem ? null : e.saiu;
        anunciar({
          tipo: 'aviso',
          texto: textoEntrouNoLugar(curtoDe(e.quem), saiu === null ? null : curtoDe(saiu)),
          falado: `${textoEntrouNoLugar(inteiroDe(e.quem), saiu === null ? null : inteiroDe(saiu))}.`,
          dupla: duplaDe(e.lugar),
          ms: AVISO_MS,
        });
        break;
      }
    }
  }
  return espalharAvisos(novos).anuncios;
}

/**
 * Os carimbos pequenos da mesma jogada (a fila sentando dois na revanche e o "Caio é o mão") saem
 * um depois do outro: cada um começa quando o anterior acaba. O `em` anda igual em todos os
 * celulares, que veem os mesmos eventos. `livreDesde`: quando o lugar do carimbo pequeno fica livre
 * (a tela junta os avisos que não são de evento, como "Olha quem voltou", aos que já estão na fila);
 * `livre`, quando fica livre depois destes.
 */
export function espalharAvisos(anuncios: readonly AnuncioDoEvento[], livreDesde = -Infinity): { anuncios: AnuncioDoEvento[]; livre: number } {
  let livre = livreDesde;
  const espalhados = anuncios.map((a) => {
    if (a.anuncio.tipo !== 'aviso') return a;
    const em = Math.max(a.em, livre);
    livre = em + (a.anuncio.ms ?? AVISO_CURTO_MS) + ENTRE_AVISOS_MS;
    return em === a.em ? a : { ...a, em };
  });
  return { anuncios: espalhados, livre };
}

/** O maior número de evento da visão (o que a tela já viu). */
export function ultimoEvento(visao: VisaoDoTruco): number {
  return visao.eventos.at(-1)?.n ?? 0;
}

export type Momento =
  /** Ainda falta `ms` para o ponto comum. */
  | { tipo: 'esperar'; ms: number }
  /** Já: com som até `ATRASO_COM_SOM_MS` depois do ponto; depois, só a imagem. */
  | { tipo: 'agora'; som: boolean }
  /** Atrasado demais (reconexão): nada. */
  | { tipo: 'pular' };

/** Quando o efeito de todos de um evento do `em` toca, com o relógio da sala em `agora` (5.1). */
export function momentoDoEfeito(em: number, agora: number): Momento {
  const ponto = em + ATRASO_COMUM_MS;
  if (agora < ponto) return { tipo: 'esperar', ms: ponto - agora };
  const atraso = agora - ponto;
  if (atraso > ATRASO_MAXIMO_MS) return { tipo: 'pular' };
  return { tipo: 'agora', som: atraso <= ATRASO_COM_SOM_MS };
}

/* ------------------------------------------------------------------ Queda, retorno e quem assiste ([14], [15], [19]) */

/** O aviso de volta que a sala manda a todos (efêmero da própria sala, só em jogos com `presencaImporta`, 2d). */
export interface Volta {
  jogador: string;
  /** Pela chave guardada no aparelho, ou digitando o nome de quem estava fora. */
  como: 'chave' | 'nome';
  /** Quanto tempo ficou fora (0 se a sala nem chegou a vê-lo fora). */
  foraMs: number;
  /** Relógio da sala. */
  em: number;
}

/** O aviso de volta, lido com cuidado (vem da rede); qualquer outra coisa (um arremesso, um formato estranho), null. */
export function lerVolta(efemero: Efemero): Volta | null {
  if (efemero.de !== AUTOR_DA_SALA || typeof efemero.dados !== 'object' || efemero.dados === null) return null;
  const { tipo, jogador, como, foraMs } = efemero.dados as Record<string, unknown>;
  if (tipo !== 'voltou' || typeof jogador !== 'string' || (como !== 'chave' && como !== 'nome') || typeof foraMs !== 'number') return null;
  return { jogador, como, foraMs, em: efemero.em };
}

/**
 * "Olha quem voltou: Duda!" ([14]; 7.6), só na partida e só de quem importa à mesa: quem está
 * sentado, ou sentava (e alguém está no lugar). Pelo nome, sempre: é a proteção (a mesa vê na hora
 * que a Duda de verdade não voltou). Pela chave, só de quem está sentado e ficou fora a tolerância
 * inteira (a mesa chegou a parar); voltou antes disso, nada para ninguém. `n`: o número do
 * anúncio, que a tela escolhe (não é de evento).
 */
export function anuncioDaVolta(volta: Volta, n: number, visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): AnuncioDoEvento | null {
  if (visao.fase !== 'partida') return null;
  const sentado = visao.lugares.findIndex((l) => l.id === volta.jogador);
  const antes = visao.sentavaAntes.indexOf(volta.jogador);
  const vale = volta.como === 'nome' ? sentado >= 0 || antes >= 0 : sentado >= 0 && volta.foraMs >= TOLERANCIA_DE_SAIDA_MS;
  if (!vale) return null;
  const nome = nomeDe(volta.jogador, jogadores);
  return {
    n,
    em: volta.em,
    anuncio: {
      tipo: 'aviso',
      texto: textoVoltou(nomeCurtoDe(volta.jogador, jogadores, letras)),
      falado: textoVoltou(nome || '?'),
      dupla: duplaDe(sentado >= 0 ? sentado : antes),
      ms: AVISO_MS,
    },
  };
}

/**
 * "Edu está assistindo" ([6]): quem passou a assistir com a partida andando, de uma visão para a
 * seguinte, uma vez por pessoa. `vistos`: quem a tela já viu assistindo (a tela guarda todos, desde
 * a primeira visão: quem já assistia quando a partida começou não é anunciado). Também fica de fora
 * quem acabou de sair de um lugar (deu o lugar) e quem sentava num lugar e voltou para assistir
 * (esse é de "Olha quem voltou" e "Edu está no seu lugar.").
 */
export function chegaramParaAssistir(antes: VisaoDoTruco | null, agora: VisaoDoTruco, vistos: ReadonlySet<string>): string[] {
  if (antes === null || antes.fase !== 'partida' || agora.fase !== 'partida') return [];
  return agora.assistindo.filter(
    (id) => !vistos.has(id) && !antes.assistindo.includes(id) && !antes.lugares.some((l) => l.id === id) && !agora.sentavaAntes.includes(id),
  );
}

/** O carimbo pequeno "Edu está assistindo", sem a forma de dupla (quem assiste não tem). */
export function avisoDeQuemAssiste(id: string, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): Extract<Anuncio, { tipo: 'aviso' }> {
  const nome = nomeDe(id, jogadores);
  return { tipo: 'aviso', texto: textoEstaAssistindo(nomeCurtoDe(id, jogadores, letras)), falado: `${textoEstaAssistindo(nome || '?')}.`, ms: AVISO_MS };
}

/**
 * Quem arruma a mesa caiu e o papel passou ([14], [19]): "Bia agora arruma a mesa." (na partida,
 * "Bia pode encerrar a partida."), em todos, assim que passa; no celular da Bia, "Agora você…".
 * Quando quem criou a sala (o primeiro da lista) volta, o papel volta para ele sem aviso. Na
 * primeira visão (`antes` null), nada. Com a mesa parada, nada também: a faixa da pausa já traz
 * a linha "Bia pode encerrar a partida." ([14]), e o aviso por cima cobriria o "Sentar no lugar
 * de…" de quem assiste bem na hora em que ele aparece.
 */
export function avisoDeAnfitriao(antes: VisaoDoTruco | null, agora: VisaoDoTruco, jogadores: readonly Jogador[]): string | null {
  const novo = agora.anfitriao;
  if (antes === null || novo === null || novo === antes.anfitriao || novo === jogadores[0]?.id) return null;
  if (agora.fase === 'partida' && agora.esperando.length > 0) return null;
  const nome = novo === agora.eu ? null : nomeDe(novo, jogadores) || '?';
  return agora.fase === 'partida' ? textoPodeEncerrar(nome) : textoAgoraArruma(nome);
}

/**
 * O aviso curto do último evento que só se lê, sem carimbo, em qualquer tela: "Ana encerrou a
 * partida." ([14]) e "Ana desligou a visão das mãos para quem assiste." ([2]). O nome é o de quem
 * arruma a mesa agora (o evento não guarda quem foi).
 */
export function avisoDoEvento(visao: VisaoDoTruco, jogadores: readonly Jogador[]): { n: number; em: number; texto: string } | null {
  for (let i = visao.eventos.length - 1; i >= 0; i--) {
    const e = visao.eventos[i]!;
    if (e.tipo !== 'encerrada' && e.tipo !== 'visaoDosEspectadores') continue;
    const nome = nomeDe(visao.anfitriao, jogadores) || 'Quem arruma a mesa';
    return { n: e.n, em: e.em, texto: e.tipo === 'encerrada' ? textoEncerrou(nome) : textoVisaoDasMaos(nome, e.ver) };
  }
  return null;
}

/** A faixa a giz no meio da mesa parada ([14]). */
export interface FaixaDaPausa {
  /** Os lugares de quem a mesa espera, na ordem (os nomes vão pintados na cor da dupla). */
  lugares: number[];
  /** Os nomes deles: o inteiro com um só; os curtos com dois ou mais. */
  nomes: string[];
  /** As reticências que andam depois do último nome (sem elas quando ele já termina em "…"). */
  reticencias: boolean;
  /** "O jogo continua quando voltar." */
  continua: string;
  /** As linhas a mais: "Alguém pode entrar com o código…" (ninguém assistindo) e "Bia pode encerrar a partida.". */
  extras: string[];
}

/** A faixa da mesa parada: alguém sentado está fora da sala há a tolerância inteira. Senão, null. */
export function faixaDaPausa(visao: VisaoDoTruco, jogadores: readonly Jogador[], codigo: string, letras = LETRAS_DO_NOME_CURTO): FaixaDaPausa | null {
  if (visao.fase !== 'partida' || visao.esperando.length === 0) return null;
  const lugares = [...visao.esperando];
  const nomes = lugares.map((lugar) =>
    lugares.length > 1 ? nomeCurtoDe(visao.lugares[lugar]!.id, jogadores, letras) : nomeDoLugar(visao, jogadores, lugar) || '?',
  );
  const extras: string[] = [];
  if (visao.assistindo.length === 0) extras.push(textoAlguemPodeSentar(codigo));
  const anfitriao = visao.anfitriao;
  if (anfitriao !== null && anfitriao !== jogadores[0]?.id) extras.push(textoPodeEncerrar(anfitriao === visao.eu ? null : nomeDe(anfitriao, jogadores) || '?'));
  return { lugares, nomes, reticencias: !nomes.at(-1)!.endsWith('…'), continua: textoOJogoContinua(lugares.length), extras };
}

/** O balão acima da mão de quem está no lugar pedido ([14]). */
export interface PedidoParaMim {
  /** "Duda quer o lugar de volta." / "Duda B quer o lugar." */
  texto: string;
  /** "Devolver" / "Dar o lugar". */
  dar: string;
  /** Quem pede é quem sentava ali antes. */
  deVolta: boolean;
}

/**
 * O pedido para o meu lugar, enquanto ninguém respondeu e quem pediu está na sala (● agora: fora
 * dela, a sala não deixaria dar o lugar). Nada trava enquanto ele está aberto.
 */
export function pedidoParaMim(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): PedidoParaMim | null {
  const pedido = visao.pedidoDeLugar;
  if (visao.fase !== 'partida' || pedido === null || pedido.recusadoEm !== null || visao.meuLugar === null || pedido.lugar !== visao.meuLugar) return null;
  if (!jogadores.some((j) => j.id === pedido.quem && j.conectado)) return null;
  const deVolta = visao.sentavaAntes[pedido.lugar] === pedido.quem;
  return { texto: textoQuerOLugar(nomeCurtoDe(pedido.quem, jogadores, letras), deVolta), dar: textoDarOLugar(deVolta), deVolta };
}

/** O meu pedido, enquanto assisto: esperando a resposta, ou recusado (o botão fica apagado até `ate`, 30 s). */
export type MeuPedido = { tipo: 'esperando'; lugar: number; texto: string } | { tipo: 'recusado'; lugar: number; texto: string; ate: number };

/** O meu pedido de lugar ([14]): "Esperando Edu responder…" ou "Edu vai continuar. Você pode pedir de novo." (30 s). */
export function meuPedidoDeLugar(visao: VisaoDoTruco, jogadores: readonly Jogador[], agora: number, letras = LETRAS_DO_NOME_CURTO): MeuPedido | null {
  const pedido = visao.pedidoDeLugar;
  if (visao.fase !== 'partida' || pedido === null || pedido.quem !== visao.eu || visao.meuLugar !== null) return null;
  const nome = nomeCurtoDe(visao.lugares[pedido.lugar]!.id, jogadores, letras);
  if (pedido.recusadoEm === null) return { tipo: 'esperando', lugar: pedido.lugar, texto: textoEsperandoResponder(nome) };
  const ate = pedido.recusadoEm + ESPERA_PARA_PEDIR_DE_NOVO_MS;
  return agora < ate ? { tipo: 'recusado', lugar: pedido.lugar, texto: textoVaiContinuar(nome), ate } : null;
}

/**
 * Quem voltou e encontrou alguém no lugar ([14]): "Edu está no seu lugar." · Pedir o lugar de
 * volta. Com o Edu fora da sala, null: dá para sentar direto ("Sentar no lugar de Edu").
 */
export function quemEstaNoMeuLugar(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): { lugar: number; texto: string } | null {
  if (visao.fase !== 'partida' || visao.meuLugar !== null) return null;
  const lugar = visao.sentavaAntes.indexOf(visao.eu);
  if (lugar < 0 || visao.podeSentar.includes(lugar)) return null;
  return { lugar, texto: textoEstaNoSeuLugar(nomeCurtoDe(visao.lugares[lugar]!.id, jogadores, letras)) };
}
