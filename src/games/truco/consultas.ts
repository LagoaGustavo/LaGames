/**
 * Derivados da visão para as telas do Truco (design 7.2), puros e testados em Node: onde cada
 * lugar aparece na MINHA tela (eu embaixo; quem assiste, a azul embaixo), os nomes, a linha da
 * vez, o chip do valor, os botões possíveis por fase (com o grito da escada e o aumentar da
 * resposta, [8]), o painel da resposta, a faixa do pedido, as linhas do Começar e o lugar vago da
 * mesa de arrumar ([2]); a decisão da mão de onze e a mão do parceiro ([11]), o círculo de giz da
 * lousa (2.9), o fim da partida e a Revanche ([13]) e os itens do menu por papel ([17]); a mesa
 * sem conexão (a mão travada e os botões desligados, [14]) e o que quem assiste vê e pode fazer
 * ([15]: segurar para ver as mãos, sentar no lugar de quem caiu). As frases estão em textos.ts;
 * aqui se escolhe qual vale.
 *
 * A presença vem de dois lugares: `jogadores` da sala (● agora) e a visão (`lugares[].ausente`
 * e `assistindo`, que já descontam a tolerância de saída de 15 s).
 */
import type { StatusDaSala } from '../../core/jogo';
import type { Jogador } from '../../core/sala/contrato';
import { ERGUE_DA_MIRA, FOLGA_DO_DEDO } from './gestoDaMao';
import { CARTAS_NA_MAO, LUGARES, postoDe, type Carta, type Posto } from './motor/cartas';
import { duplaPodePedir, pedidoInutil, proximoValor, valorAoCorrer } from './motor/escada';
import { FORCA_COBERTA, forcaDaJogada, manilhaDa } from './motor/forca';
import { CORRER_DA_ONZE, VALE_NA_ONZE } from './motor/mao';
import { PONTOS_DA_MAO_DE_ONZE, duplaDe, outraDupla, parceiroDe, vencedorDaPartida, type Dupla } from './motor/placar';
import {
  LETRAS_DO_NOME_CURTO,
  TEXTO_CONFIRMA_SAIR_DA_MESA,
  TEXTO_CONFIRMA_SAIR_DA_SALA,
  TEXTO_DECIDAM_ANTES,
  TEXTO_ESPERANDO_O_TRUCO,
  TEXTO_MELOU,
  TEXTO_MELOU_A_PRIMEIRA,
  TEXTO_MELOU_DE_NOVO,
  TEXTO_MELOU_NAS_TRES,
  TEXTO_NAO_EH_SUA_VEZ,
  TEXTO_NINGUEM_MARCA,
  TEXTO_SUA_VEZ,
  gritoDoValor,
  nomeCurto,
  textoCorreram,
  textoDaDupla,
  textoDaVazaJogada,
  textoDecideARevanche,
  textoDecidindo,
  textoDoBotaoDaFila,
  textoDoValor,
  textoEsperando,
  textoEsperandoResposta,
  textoFaltaGente,
  textoForaDaSala,
  textoForaDaSalaNoFim,
  textoLevaQuemGanhouAPrimeira,
  textoLevam,
  textoLevamPelaPrimeira,
  textoLevaramAMao,
  textoLevou,
  textoConfirmaSentar,
  textoPlacarFinal,
  textoQuemComeca,
  textoResumoDaPartida,
  textoSenteAqui,
  textoSoVoce,
  textoTentos,
  textoVenceram,
  textoVezDe,
  textoVezDeSentar,
  type GritoDoPedido,
} from './textos';
import { RECUSA_DA_MESA_MUDOU, type AcaoDoTruco, type EventoVisivel, type JogadaVisivel, type VazaVisivel, type VisaoDoTruco } from './tipos';

/* ------------------------------------------------------------------ Lugares na minha tela */

/** Onde um lugar aparece na tela: a ordem da vez segue a mesa física, no sentido anti-horário ([4], regra 4). */
export type Posicao = 'baixo' | 'direita' | 'cima' | 'esquerda';

/** Na ordem da vez a partir de quem está embaixo: eu → à minha direita → em frente → à minha esquerda. */
export const POSICOES: readonly Posicao[] = ['baixo', 'direita', 'cima', 'esquerda'];

/** Quem fica embaixo na tela: eu; para quem assiste, o lugar 0 (a azul embaixo, igual para todos os espectadores, [15]). */
export function lugarDeBaixo(meuLugar: number | null): number {
  return meuLugar ?? 0;
}

export function posicaoNaTela(lugar: number, meuLugar: number | null): Posicao {
  return POSICOES[(lugar - lugarDeBaixo(meuLugar) + LUGARES) % LUGARES];
}

export function lugarNaPosicao(posicao: Posicao, meuLugar: number | null): number {
  return (lugarDeBaixo(meuLugar) + POSICOES.indexOf(posicao)) % LUGARES;
}

/** A coluna da esquerda da lousa e a dupla de baixo na mesa: a minha; para quem assiste, a azul (2.9). */
export function duplaDaEsquerda(meuLugar: number | null): Dupla {
  return duplaDe(lugarDeBaixo(meuLugar));
}

/** A classe de cor de cada dupla (`tc-dupla-azul` / `tc-dupla-laranja`). */
export const COR_DA_DUPLA: Readonly<Record<Dupla, 'azul' | 'laranja'>> = { 0: 'azul', 1: 'laranja' };

/** Os dois lugares de uma dupla, na ordem (0 e 2; 1 e 3). */
export function lugaresDaDupla(dupla: Dupla): [number, number] {
  return [dupla, dupla + 2];
}

/* ------------------------------------------------------------------ Nomes */

/** O nome de alguém da sala ('' se não está na lista). */
export function nomeDe(id: string | null, jogadores: readonly Jogador[]): string {
  if (id === null) return '';
  return jogadores.find((j) => j.id === id)?.nome ?? '';
}

/**
 * O nome curto de alguém da sala (o das plaquinhas), sem confundir com outra pessoa: se outra pessoa
 * da sala tem o mesmo nome curto ("Duda" e "Duda B": quem perdeu a identidade e entrou com outro
 * nome, [14]), vem junto a inicial da 2ª palavra ("Duda B", "Maria E."). "?" se não está na lista.
 */
export function nomeCurtoDe(id: string | null, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): string {
  const nome = nomeDe(id, jogadores);
  const curto = nomeCurto(nome, letras);
  if (!curto) return '?';
  if (!jogadores.some((j) => j.id !== id && nomeCurto(j.nome, letras) === curto)) return curto;
  const segunda = Array.from(nome.trim().split(/\s+/)[1] ?? '');
  if (segunda.length === 0) return curto;
  return `${curto} ${segunda[0]!.toLocaleUpperCase('pt-BR')}${segunda.length > 1 ? '.' : ''}`;
}

/** O nome de quem está sentado no lugar ('' se vago). */
export function nomeDoLugar(visao: VisaoDoTruco, jogadores: readonly Jogador[], lugar: number): string {
  return nomeDe(visao.lugares[lugar]?.id ?? null, jogadores);
}

/** "Ana e Bia": os nomes inteiros da dupla, para as frases. */
export function nomesDaDupla(visao: VisaoDoTruco, jogadores: readonly Jogador[], dupla: Dupla): string {
  return textoDaDupla(lugaresDaDupla(dupla).map((lugar) => nomeDoLugar(visao, jogadores, lugar) || '?'));
}

/** "Ana·Bia": os nomes curtos da dupla, para a lousa. */
export function nomesCurtosDaDupla(visao: VisaoDoTruco, jogadores: readonly Jogador[], dupla: Dupla): string {
  return lugaresDaDupla(dupla)
    .map((lugar) => nomeCurto(nomeDoLugar(visao, jogadores, lugar)) || '?')
    .join('·');
}

/* ------------------------------------------------------------------ Presença */

/** Quem está na sala agora para a mesa: ● ou fora há menos da tolerância (a visão já desconta os 15 s). */
function presentes(visao: VisaoDoTruco): Set<string> {
  const sentados = visao.lugares.flatMap((l) => (l.id !== null && !l.ausente ? [l.id] : []));
  return new Set([...sentados, ...visao.assistindo]);
}

function conectado(id: string, jogadores: readonly Jogador[]): boolean {
  return jogadores.some((j) => j.id === id && j.conectado);
}

/** Eu arrumo a mesa. */
export function souAnfitriao(visao: VisaoDoTruco): boolean {
  return visao.anfitriao === visao.eu;
}

/* ------------------------------------------------------------------ Mesa de arrumar ([2]) */

export interface Comecar {
  /** Só quem arruma a mesa vê o botão. */
  botao: boolean;
  /** Os 4 sentados e todos ● (a mesma conta das regras). */
  ativo: boolean;
  /** A linha embaixo do botão (ou, para os outros, no lugar dele); null quando não há o que dizer. */
  linha: string | null;
}

/**
 * O botão Começar e a linha embaixo dele ([2]). Para quem arruma, a primeira que vale: só você na
 * sala; falta gente; alguém sentado fora da sala (passou da tolerância: dá para tirar do lugar);
 * alguém sentado fora há menos (a mesa espera). Para os outros, quem começa.
 */
export function comecar(visao: VisaoDoTruco, jogadores: readonly Jogador[], codigo: string): Comecar {
  if (!souAnfitriao(visao)) return { botao: false, ativo: false, linha: textoQuemComeca(nomeDe(visao.anfitriao, jogadores)) };
  const linha = linhaDoComecar(visao, jogadores, codigo);
  return { botao: true, ativo: linha === null, linha };
}

function linhaDoComecar(visao: VisaoDoTruco, jogadores: readonly Jogador[], codigo: string): string | null {
  const outros = [...presentes(visao)].filter((id) => id !== visao.eu);
  if (outros.length === 0) return textoSoVoce(codigo);
  const vazios = visao.lugares.filter((l) => l.id === null).length;
  if (vazios > 0) return textoFaltaGente(vazios);
  const fora = visao.lugares.find((l) => l.ausente);
  if (fora) return textoForaDaSala(nomeDe(fora.id, jogadores));
  const saindo = visao.lugares.find((l) => !conectado(l.id as string, jogadores));
  if (saindo) return textoEsperando(nomeDe(saindo.id, jogadores));
  return null;
}

export interface LugarVago {
  texto: string;
  /** Em destaque: só no celular do 1º de próximo presente ([2]). */
  destaque: boolean;
  /** Tocar senta (quem assiste) ou muda de lugar (quem arruma a mesa). Ninguém é impedido pela fila. */
  podeTocar: boolean;
}

/** Como aparece um lugar vago na mesa de arrumar: "Edu, sente aqui" para ele, "Vez de Edu sentar" para os outros. */
export function lugarVago(visao: VisaoDoTruco, jogadores: readonly Jogador[]): LugarVago {
  const podeTocar = visao.meuLugar === null || souAnfitriao(visao);
  const primeiro = visao.primeiroDaFila;
  if (primeiro !== null) {
    const nome = nomeCurto(nomeDe(primeiro, jogadores));
    if (primeiro === visao.eu) return { texto: textoSenteAqui(nome), destaque: true, podeTocar };
    return { texto: textoVezDeSentar(nome), destaque: false, podeTocar };
  }
  return { texto: podeTocar ? 'Sentar aqui' : 'Lugar vago', destaque: false, podeTocar };
}

/**
 * Quem o anfitrião pode ter escolhido para mover: quem está sentado (mesmo fora da sala: é assim
 * que se tira do lugar) ou assistindo agora. Quem assistia e saiu da sala some da escolha (a lista
 * da sala nunca tira ninguém, então ela não serve para isso).
 */
export function podeSerMovido(visao: VisaoDoTruco, id: string): boolean {
  return visao.lugares.some((l) => l.id === id) || visao.assistindo.includes(id);
}

/** A fila "de próximo", na ordem, com quem está fora apagado ([2]: é pulado até voltar). */
export function filaVisivel(visao: VisaoDoTruco, jogadores: readonly Jogador[]): { id: string; nome: string; fora: boolean }[] {
  return visao.fila.map((id) => ({ id, nome: nomeDe(id, jogadores), fora: visao.filaFora.includes(id) }));
}

/**
 * O botão da fila, só para quem não tem lugar: "Ficar de próximo" ou "Você é o 2º de próximo ·
 * Sair da fila". A posição conta só quem está presente (quem está fora é pulado).
 */
export function botaoDaFila(visao: VisaoDoTruco): string | null {
  if (visao.meuLugar !== null) return null;
  if (!visao.fila.includes(visao.eu)) return textoDoBotaoDaFila(null);
  const antes = visao.fila.slice(0, visao.fila.indexOf(visao.eu)).filter((id) => !visao.filaFora.includes(id));
  return textoDoBotaoDaFila(antes.length + 1);
}

/* ------------------------------------------------------------------ Toque duplo */

/** Até quanto tempo depois a mesma ação conta como toque duplo (ms). */
export const JANELA_DO_TOQUE_DUPLO_MS = 2_000;

/**
 * O filtro do toque duplo: a mesma ação de novo antes de a sala responder (a visão e o aviso ainda
 * são os de quando a primeira saiu) não vai. A segunda seria recusada ("Você já está na mesa.",
 * "A partida já começou.") e viraria um aviso sem sentido. Depois de a visão mudar, ou de chegar
 * um aviso (a recusa da primeira, ou "sem conexão"), a mesma ação vale de novo; e também depois de
 * `janela` ms (`agora`, em ms): a sala não respondeu, a carta otimista voltou para a mão e a pessoa
 * joga de novo.
 */
export function criarFiltroDeToqueDuplo(janela = JANELA_DO_TOQUE_DUPLO_MS): (acao: unknown, visao: unknown, aviso: unknown, agora?: number) => boolean {
  let ultimo: { chave: string; visao: unknown; aviso: unknown; agora: number } | null = null;
  return (acao, visao, aviso, agora = 0) => {
    const chave = JSON.stringify(acao);
    if (ultimo !== null && ultimo.chave === chave && ultimo.visao === visao && ultimo.aviso === aviso && agora - ultimo.agora < janela) return false;
    ultimo = { chave, visao, aviso, agora };
    return true;
  };
}

/* ------------------------------------------------------------------ Botões possíveis */

export type Botoes =
  | {
      fase: 'mesa';
      anfitriao: boolean;
      /** Lugares vagos que eu posso tocar (sentar, ou, para quem arruma, mudar de lugar). */
      sentarEm: number[];
      levantar: boolean;
      /** Quem arruma toca numa pessoa e depois num lugar (ou em Assistir). */
      mover: boolean;
      sortear: boolean;
      fila: 'entrar' | 'sair' | null;
      /** Quem arruma liga e desliga "Quem assiste vê as mãos"; os outros só leem. */
      verMaos: boolean;
      comecar: boolean;
    }
  | {
      fase: 'partida';
      anfitriao: boolean;
      jogar: boolean;
      /** O pedido que eu posso gritar agora (3 = TRUCO, 6, 9, 12) ou null: o botão não aparece. */
      pedir: number | null;
      responder: boolean;
      /** Respondendo, o aumentar (6 = SEIS!, 9, 12) ou null: o botão some (doze, ou subir não muda nada). */
      aumentar: number | null;
      decidirOnze: boolean;
      /** Para quem assiste: os lugares de quem está fora da sala (sentar no lugar, [14]). */
      sentarNoLugar: number[];
      fila: 'entrar' | 'sair' | null;
    }
  | {
      fase: 'fim';
      anfitriao: boolean;
      /** Revanche e Mudar a mesa: só quem arruma ([13]). */
      revanche: boolean;
      mudarMesa: boolean;
      levantar: boolean;
      fila: 'entrar' | 'sair' | null;
    };

/**
 * Sem conexão ([14], 4.20: "Sem conexão. Tentando voltar…"): até a sala voltar, a mão vira de
 * costas e não abre, e nenhum botão de jogo funciona (o que sairia daqui não chegaria à sala).
 */
export function semConexao(status: StatusDaSala): boolean {
  return status !== 'conectado';
}

/**
 * O que eu posso tocar agora, por fase (o servidor confere tudo de novo; aqui é só o que aparece).
 * Sem conexão (`status`), na partida nada funciona: a mão não joga, não há grito, resposta, decisão,
 * sentar no lugar nem fila. Na mesa de arrumar e no fim os botões ficam (a ação vira o aviso de
 * "sem conexão" da sala), para a tela não mudar de forma a cada tropeço da rede.
 */
export function botoesPossiveis(visao: VisaoDoTruco, jogadores: readonly Jogador[], status: StatusDaSala = 'conectado'): Botoes {
  const anfitriao = souAnfitriao(visao);
  const fila = visao.meuLugar !== null ? null : visao.fila.includes(visao.eu) ? 'sair' : 'entrar';
  if (visao.fase === 'partida' && semConexao(status)) {
    return { fase: 'partida', anfitriao, jogar: false, pedir: null, responder: false, aumentar: null, decidirOnze: false, sentarNoLugar: [], fila: null };
  }
  switch (visao.fase) {
    case 'mesa': {
      const vagos = visao.lugares.flatMap((l, lugar) => (l.id === null ? [lugar] : []));
      const sentados = LUGARES - vagos.length;
      return {
        fase: 'mesa',
        anfitriao,
        sentarEm: visao.meuLugar === null || anfitriao ? vagos : [],
        levantar: visao.meuLugar !== null,
        mover: anfitriao,
        sortear: anfitriao && sentados === LUGARES,
        fila,
        verMaos: anfitriao,
        comecar: anfitriao && sentados === LUGARES && visao.lugares.every((l) => conectado(l.id as string, jogadores)),
      };
    }
    case 'partida':
      return {
        fase: 'partida',
        anfitriao,
        jogar: podeJogar(visao),
        pedir: pedidoPossivel(visao),
        responder: podeResponder(visao),
        aumentar: aumentoPossivel(visao),
        decidirOnze: podeDecidirOnze(visao),
        sentarNoLugar: visao.meuLugar === null ? visao.podeSentar : [],
        fila,
      };
    case 'fim':
      return {
        fase: 'fim',
        anfitriao,
        revanche: anfitriao,
        mudarMesa: anfitriao,
        levantar: visao.meuLugar !== null,
        fila,
      };
  }
}

/** Mão em jogo, sem pausa, e eu sentado: dá para mexer nela. */
function maoAberta(visao: VisaoDoTruco): visao is VisaoDoTruco & { mao: NonNullable<VisaoDoTruco['mao']>; meuLugar: number } {
  return visao.mao !== null && visao.mao.fim === null && visao.meuLugar !== null && visao.esperando.length === 0;
}

function podeJogar(visao: VisaoDoTruco): boolean {
  if (!maoAberta(visao)) return false;
  const { mao, meuLugar } = visao;
  return mao.vez === meuLugar && mao.pedido === null && mao.decisaoOnze === null;
}

/** A mesma conta do motor (`pedidoDisponivel`), a partir da visão. */
function pedidoPossivel(visao: VisaoDoTruco): number | null {
  if (!podeJogar(visao)) return null;
  const { mao, meuLugar, placar } = visao as VisaoDoTruco & { mao: NonNullable<VisaoDoTruco['mao']>; meuLugar: number };
  if (mao.especial !== null) return null;
  const dupla = duplaDe(meuLugar);
  if (!duplaPodePedir(mao.podeAumentar, dupla)) return null;
  const valor = proximoValor(mao.valor);
  if (valor === null || pedidoInutil(placar, dupla, mao.valor)) return null;
  return valor;
}

function podeResponder(visao: VisaoDoTruco): boolean {
  return maoAberta(visao) && visao.mao.pedido !== null && visao.mao.pedido.dupla !== duplaDe(visao.meuLugar);
}

/**
 * A mesma conta do motor (`aumentoDisponivel`), a partir da visão: o degrau seguinte ao do pedido,
 * se houver, e se subir ainda muda alguma coisa. O "valor se ganhar" é o do pedido (aceitando, a
 * mão já passa a valer isso): com 9 respondendo a um TRUCO, 9 + 3 ≥ 12 e o SEIS! some (7.3).
 */
function aumentoPossivel(visao: VisaoDoTruco): number | null {
  if (!podeResponder(visao)) return null;
  const { mao, meuLugar, placar } = visao as VisaoDoTruco & { mao: NonNullable<VisaoDoTruco['mao']>; meuLugar: number };
  const pedido = mao.pedido!;
  const valor = proximoValor(pedido.valor);
  if (valor === null || pedidoInutil(placar, duplaDe(meuLugar), pedido.valor)) return null;
  return valor;
}

function podeDecidirOnze(visao: VisaoDoTruco): boolean {
  return maoAberta(visao) && visao.mao.decisaoOnze === duplaDe(visao.meuLugar);
}

/* ------------------------------------------------------------------ A mesa ([5] e [6]) */

/** O posto das manilhas desta mão (o chip "Manilha: K"). */
export function postoDaManilha(vira: Carta): Posto {
  return manilhaDa(vira);
}

export function ehManilha(carta: Carta, vira: Carta): boolean {
  return postoDe(carta) === manilhaDa(vira);
}

/**
 * O chip do valor ([6]): "Vale 1" apagado no começo; depois de um pedido aceito, na cor de quem
 * pediu por último (a outra dupla da que pode aumentar); "Mão de onze · vale 3" (a mão inteira, também
 * depois de a dupla correr: o motor deixa o valor em 1 aí); "Mão de ferro".
 */
export function chipDoValor(visao: VisaoDoTruco): { texto: string; dupla: Dupla | null } | null {
  const mao = visao.mao;
  if (mao === null) return null;
  const pediu = mao.especial === null && mao.valor > 1 && mao.podeAumentar !== null ? outraDupla(mao.podeAumentar) : null;
  return { texto: textoDoValor(mao.especial === 'onze' ? VALE_NA_ONZE : mao.valor, mao.especial), dupla: pediu };
}

/** O que diz a linha entre a mesa e a mão ([6]). */
export type LinhaDaVez =
  | { tipo: 'sua' }
  | { tipo: 'vez'; lugar: number }
  /** Pedido aberto: quem pediu, o parceiro e quem assiste esperam a dupla desafiada ([8]). */
  | { tipo: 'resposta'; lugares: number[] }
  /** Mão de onze: a outra dupla e quem assiste esperam a decisão ([11]). */
  | { tipo: 'decidindo'; dupla: Dupla }
  /** A mesa parou: sentado fora da sala ([14]). */
  | { tipo: 'esperando'; lugares: number[] };

/** A linha da vez, ou null (mão fechada; quem responde ou decide tem o próprio painel). */
export function linhaDaVez(visao: VisaoDoTruco): LinhaDaVez | null {
  const mao = visao.mao;
  if (mao === null || mao.fim !== null) return null;
  if (visao.esperando.length > 0) return { tipo: 'esperando', lugares: [...visao.esperando] };
  const minhaDupla = visao.meuLugar === null ? null : duplaDe(visao.meuLugar);
  if (mao.decisaoOnze !== null) return minhaDupla === mao.decisaoOnze ? null : { tipo: 'decidindo', dupla: mao.decisaoOnze };
  if (mao.pedido !== null) {
    const desafiada = outraDupla(mao.pedido.dupla);
    return minhaDupla === desafiada ? null : { tipo: 'resposta', lugares: lugaresDaDupla(desafiada) };
  }
  return mao.vez === visao.meuLugar ? { tipo: 'sua' } : { tipo: 'vez', lugar: mao.vez };
}

/**
 * A linha da vez em texto corrido (os testes e, na etapa 12, os anúncios para o leitor de tela); a
 * tela monta a mesma linha com os nomes pintados na cor da dupla (Partida.tsx).
 */
export function textoDaLinhaDaVez(linha: LinhaDaVez, visao: VisaoDoTruco, jogadores: readonly Jogador[]): string {
  const nome = (lugar: number) => nomeDoLugar(visao, jogadores, lugar);
  switch (linha.tipo) {
    case 'sua':
      return TEXTO_SUA_VEZ;
    case 'vez':
      return textoVezDe(nome(linha.lugar));
    case 'resposta':
      return textoEsperandoResposta(linha.lugares.map(nome));
    case 'decidindo':
      return textoDecidindo(nomesDaDupla(visao, jogadores, linha.dupla));
    case 'esperando':
      return textoEsperando(textoDaDupla(linha.lugares.map(nome)));
  }
}

/** Quantas cartas eu tenho (a minha mão de costas; na mão de ferro, as posições viradas). */
export function minhasCartas(visao: VisaoDoTruco): number {
  const minhas = visao.mao?.minhas;
  if (!minhas) return 0;
  if ('viradas' in minhas) return minhas.viradas.length;
  return minhas.filter((c) => c !== null).length;
}

/** As cartas da vaza que está na mesa (a última), com a posição de cada uma na minha tela. */
export function cartasNaMesa(visao: VisaoDoTruco): { lugar: number; posicao: Posicao; carta: Carta | null; coberta: boolean; dupla: Dupla }[] {
  const vaza = visao.mao?.vazas.at(-1);
  if (!vaza) return [];
  return vaza.jogadas.map((j) => ({
    lugar: j.lugar,
    posicao: posicaoNaTela(j.lugar, visao.meuLugar),
    carta: j.carta,
    coberta: j.coberta,
    dupla: duplaDe(j.lugar),
  }));
}

/** Os 3 marcadores das vazas ([6]): vazia, ganha por uma dupla, ou melada. */
export function marcadoresDasVazas(visao: VisaoDoTruco): (Dupla | 'empate' | null)[] {
  const vazas = visao.mao?.vazas ?? [];
  return Array.from({ length: CARTAS_NA_MAO }, (_, i) => vazas[i]?.vencedor ?? null);
}

/* ------------------------------------------------------------------ A mão ([7]) e as vazas ([9], [10]) */

/** A jogada que saiu deste celular e a sala ainda não confirmou (a carta já está na mesa, otimista). */
export interface JogadaPendente {
  /** A posição na mão (0, 1, 2). */
  indice: number;
  /** A face (null na mão de ferro: nem eu sei qual é). */
  carta: Carta | null;
  coberta: boolean;
  /** O `seq` da mesa quando saiu: mudou o `seq`, a sala já respondeu (aceitou ou a mesa mudou). */
  seq: number;
}

/** É a minha vez de jogar carta (sem pedido, sem decisão da onze, sem a mesa parada). */
export function ehMinhaVez(visao: VisaoDoTruco): boolean {
  return podeJogar(visao);
}

/** Posso jogar coberta agora: na minha vez, na 2ª ou 3ª vaza, fora da mão de ferro. */
export function possoJogarCoberta(visao: VisaoDoTruco): boolean {
  return podeJogar(visao) && visao.mao!.vazas.length > 1 && visao.mao!.especial !== 'ferro';
}

/**
 * O que a linha da vez diz quando a carta sobe sem poder ir à mesa ([7]): com truco esperando
 * resposta, "Esperando a resposta do truco."; a minha dupla decidindo a mão de onze, "Primeiro,
 * jogar ou correr." ([11]); senão, "Ainda não é sua vez.". Com a mesa parada, nada (a linha já diz
 * quem a mesa espera).
 */
export function motivoParaNaoJogar(visao: VisaoDoTruco): string | null {
  const mao = visao.mao;
  if (mao === null || mao.fim !== null || visao.meuLugar === null || podeJogar(visao) || visao.esperando.length > 0) return null;
  if (mao.decisaoOnze !== null && mao.decisaoOnze === duplaDe(visao.meuLugar)) return TEXTO_DECIDAM_ANTES;
  return mao.pedido !== null ? TEXTO_ESPERANDO_O_TRUCO : TEXTO_NAO_EH_SUA_VEZ;
}

/** O que identifica a mão dada (o PA completo na 1ª abertura de cada mão; a dica das 3 primeiras mãos). */
export function chaveDaMao(visao: VisaoDoTruco): string | null {
  return visao.mao === null ? null : `${visao.numeroDaMao}|${visao.mao.vira}`;
}

/** Uma carta da minha mão, na ordem da mão: a posição dela (para a ação) e a face ('virada' na de ferro). */
export interface CartaDaMinhaMao {
  indice: number;
  carta: Carta | 'virada';
}

/** As cartas da minha mão, sem a que acabou de sair (pendente). Quem assiste: nenhuma. */
export function minhaMao(visao: VisaoDoTruco, pendente: JogadaPendente | null = null): CartaDaMinhaMao[] {
  const minhas = visao.mao?.minhas;
  if (!minhas || visao.meuLugar === null) return [];
  const saiu = pendente?.indice;
  if ('viradas' in minhas) return minhas.viradas.filter((i) => i !== saiu).map((indice) => ({ indice, carta: 'virada' as const }));
  return minhas.flatMap((carta, indice) => (carta === null || indice === saiu ? [] : [{ indice, carta }]));
}

/**
 * O leque cabe entre as cartas da mesa e o dedo? (design [6], teto da mão aberta; pela altura da
 * tela). Com o dedo no meio da mão, o leque aberto (com a carta da mira erguida) precisa ficar
 * abaixo da borda de baixo das cartas da mesa (`teto`). Em 360 × 780 cabe; em 320 × 600 não: a
 * vaza aparece em miniatura na linha da vez e o leque desce sobre o polegar.
 */
export function cabeOLeque(medidas: { teto: number; meioDaMao: number; alturaDoLeque: number }): boolean {
  return medidas.meioDaMao - FOLGA_DO_DEDO - medidas.alturaDoLeque - ERGUE_DA_MIRA >= medidas.teto;
}

/** Quanto tempo a vaza que fechou fica na mesa, com "Bia levou." ou "Melou!" ([9]), antes da próxima. */
export const VAZA_NA_MESA_MS = 2_000;

/**
 * Os lugares com a carta que está ganhando a vaza ([6]: fica um pouco por cima; [9]: a vencedora):
 * a melhor da dupla que está na frente; dois parceiros empatados no topo, os dois. Vaza melada
 * (as duplas empatadas): nenhum. A coberta vale menos que qualquer aberta.
 */
export function lugaresGanhando(jogadas: readonly JogadaVisivel[], vira: Carta): number[] {
  const forcaDe = (j: JogadaVisivel) => (j.carta === null ? FORCA_COBERTA : forcaDaJogada({ carta: j.carta, coberta: j.coberta }, vira));
  const melhor = [-Infinity, -Infinity];
  for (const j of jogadas) melhor[duplaDe(j.lugar)] = Math.max(melhor[duplaDe(j.lugar)]!, forcaDe(j));
  if (melhor[0] === melhor[1]) return [];
  const dupla: Dupla = melhor[0]! > melhor[1]! ? 0 : 1;
  return jogadas.filter((j) => duplaDe(j.lugar) === dupla && forcaDe(j) === melhor[dupla]).map((j) => j.lugar);
}

/** O evento da última vaza que fechou (o `em` diz quando, no relógio da sala). */
function ultimaVazaFechada(visao: VisaoDoTruco): EventoVisivel | undefined {
  for (let i = visao.eventos.length - 1; i >= 0; i--) if (visao.eventos[i]!.tipo === 'vaza') return visao.eventos[i];
  return undefined;
}

/**
 * A vaza que acabou de fechar, enquanto fica na mesa (`VAZA_NA_MESA_MS` depois do evento, pelo
 * relógio da sala) e ninguém jogou na seguinte. Com a mão fechada, null (a última vaza fica até a
 * mão nova).
 */
export function vazaRecemFechada(visao: VisaoDoTruco, agora: number): { vaza: VazaVisivel; indice: number } | null {
  const mao = visao.mao;
  if (mao === null || mao.fim !== null || mao.vazas.length < 2 || mao.vazas.at(-1)!.jogadas.length > 0) return null;
  const evento = ultimaVazaFechada(visao);
  if (!evento || agora - evento.em >= VAZA_NA_MESA_MS) return null;
  const indice = mao.vazas.length - 2;
  return { vaza: mao.vazas[indice]!, indice };
}

export interface CartaNaMesa {
  lugar: number;
  posicao: Posicao;
  carta: Carta | null;
  coberta: boolean;
  dupla: Dupla;
  /** Está ganhando a vaza (ou ganhou): fica por cima. */
  ganhando: boolean;
  /** A minha, que ainda espera a sala (otimista). */
  pendente: boolean;
}

/**
 * As cartas que a mesa mostra agora, na minha tela: a vaza em jogo (com a minha jogada pendente,
 * otimista) ou, logo depois de fechar, a vaza que fechou (`fechada`), com a vencedora em destaque.
 * Com a mão fechada, a última vaza fica até a mão nova. `vaza`: qual é (0, 1, 2), para os efeitos
 * acharem as cartas dela (o destaque e o recolher, etapa 11).
 */
export function vazaNaMesa(visao: VisaoDoTruco, agora: number, pendente: JogadaPendente | null = null): { cartas: CartaNaMesa[]; fechada: boolean; vaza: number } {
  const mao = visao.mao;
  if (mao === null) return { cartas: [], fechada: false, vaza: 0 };
  const recem = pendente ? null : vazaRecemFechada(visao, agora);
  const indice = recem?.indice ?? mao.vazas.length - 1;
  const vaza = mao.vazas[indice]!;
  const meu = visao.meuLugar;
  const otimista = !recem && pendente !== null && meu !== null && !vaza.jogadas.some((j) => j.lugar === meu);
  const jogadas: JogadaVisivel[] = otimista ? [...vaza.jogadas, { lugar: meu, carta: pendente.carta, coberta: pendente.coberta }] : vaza.jogadas;
  const ganhando = lugaresGanhando(jogadas, mao.vira);
  return {
    cartas: jogadas.map((j) => ({
      lugar: j.lugar,
      posicao: posicaoNaTela(j.lugar, meu),
      carta: j.carta,
      coberta: j.coberta,
      dupla: duplaDe(j.lugar),
      ganhando: ganhando.includes(j.lugar),
      pendente: otimista && j.lugar === meu,
    })),
    fechada: recem !== null || (mao.fim !== null && vaza.vencedor !== null),
    vaza: indice,
  };
}

/** O nome curto de quem está no lugar (o das plaquinhas, com as mesmas `letras`): os anúncios cabem em 2 linhas. */
function curtoDoLugar(visao: VisaoDoTruco, jogadores: readonly Jogador[], lugar: number, letras: number): string {
  return nomeCurto(nomeDoLugar(visao, jogadores, lugar), letras) || '?';
}

/** "Bia levou." ou "Ana e Bia levaram.": quem levou a vaza (parceiros empatados no topo, os dois). */
function quemLevou(visao: VisaoDoTruco, jogadores: readonly Jogador[], vaza: VazaVisivel, vira: Carta, letras: number): string {
  return textoLevou(lugaresGanhando(vaza.jogadas, vira).map((lugar) => curtoDoLugar(visao, jogadores, lugar, letras)));
}

/**
 * O anúncio na altura da vez ([9] e o fim de mão simples de [10]; o carimbo do fim é da etapa 8):
 * uma ou duas linhas, ou null, com os nomes curtos das plaquinhas (`letras`: 6 em 320 px, como elas).
 * - Vaza que acabou de fechar: "Bia levou." / "Melou!" com a linha da UFFS embaixo.
 * - Mão fechada (até a mão nova): quem levou a última vaza e a mão; correu; melou nas três.
 */
export function anuncioDaMesa(visao: VisaoDoTruco, jogadores: readonly Jogador[], agora: number, letras = LETRAS_DO_NOME_CURTO): string[] | null {
  const mao = visao.mao;
  if (mao === null) return null;
  const nomes = (dupla: Dupla) => textoDaDupla(lugaresDaDupla(dupla).map((lugar) => curtoDoLugar(visao, jogadores, lugar, letras)));
  const fim = mao.fim;
  if (fim !== null) {
    if (fim.motivo === 'empate' || fim.vencedor === null) return [TEXTO_MELOU_NAS_TRES, TEXTO_NINGUEM_MARCA];
    if (fim.motivo === 'correu') return [textoCorreram(nomes(outraDupla(fim.vencedor))), textoTentos(nomes(fim.vencedor), fim.tentos)];
    const ultima = mao.vazas.at(-1)!;
    if (ultima.vencedor === 'empate') {
      const explica = mao.vazas.length === 2 ? textoLevamPelaPrimeira(nomes(fim.vencedor)) : textoLevaQuemGanhouAPrimeira(nomes(fim.vencedor));
      return [TEXTO_MELOU, explica];
    }
    return [quemLevou(visao, jogadores, ultima, mao.vira, letras), textoLevaramAMao(nomes(fim.vencedor))];
  }
  const recem = vazaRecemFechada(visao, agora);
  if (recem === null) return null;
  if (recem.vaza.vencedor === 'empate') return [TEXTO_MELOU, recem.indice === 0 ? TEXTO_MELOU_A_PRIMEIRA : TEXTO_MELOU_DE_NOVO];
  return [quemLevou(visao, jogadores, recem.vaza, mao.vira, letras)];
}

/** Quando o anúncio da vaza que fechou sai da mesa (relógio da sala), ou null se não há. */
export function fimDoAnuncio(visao: VisaoDoTruco, agora: number): number | null {
  if (vazaRecemFechada(visao, agora) === null) return null;
  return ultimaVazaFechada(visao)!.em + VAZA_NA_MESA_MS;
}

/**
 * Segurar os marcadores das vazas ([6]): a vaza já jogada mais perto do dedo. `centros`: o x de cada
 * casinha; só as que já fecharam contam. Nenhuma fechada: null.
 */
export function vazaMaisPerto(centros: readonly number[], x: number, marcas: readonly (Dupla | 'empate' | null)[]): number | null {
  let melhor: number | null = null;
  centros.forEach((c, i) => {
    if (marcas[i] === null || marcas[i] === undefined) return;
    if (melhor === null || Math.abs(c - x) < Math.abs(centros[melhor]! - x)) melhor = i;
  });
  return melhor;
}

/** O título do balão de uma vaza já jogada: "1ª vaza: Bia levou." / "2ª vaza: melou.". */
export function tituloDaVaza(visao: VisaoDoTruco, jogadores: readonly Jogador[], indice: number, letras = LETRAS_DO_NOME_CURTO): string {
  const mao = visao.mao;
  const vaza = mao?.vazas[indice];
  if (!mao || !vaza) return '';
  return textoDaVazaJogada(indice, vaza.vencedor === 'empate' ? null : quemLevou(visao, jogadores, vaza, mao.vira, letras));
}

/* ------------------------------------------------------------------ Truco: pedir e responder ([8]) */

/** O botão da barra do polegar: o grito do degrau que eu posso pedir agora (TRUCO! → SEIS! → NOVE! → DOZE!). */
export function gritoDoBotao(botoes: Botoes): GritoDoPedido | null {
  return botoes.fase === 'partida' && botoes.pedir !== null ? gritoDoValor(botoes.pedir) : null;
}

/** O painel da dupla desafiada ([8]): ACEITO · CORRO · aumentar, sempre nessa ordem. */
export interface PainelDaResposta {
  /** O que a mão passa a valer aceitando (ACEITO · "vale 3"). */
  aceito: number;
  corro: {
    /** Quem leva os tentos: a dupla que pediu. */
    dupla: Dupla;
    tentos: number;
    /** "Ana·Bia": os nomes curtos de quem leva (a tela tira se não couberem: fica "● +1"). */
    nomes: string;
    /** "Ana e Bia levam 1": o leitor de tela lê sempre os nomes. */
    falado: string;
  };
  /** SEIS! · "vale 6 se aceito" (NOVE!, DOZE!), ou null: ficam dois botões, mais largos. */
  aumentar: { valor: number; grito: GritoDoPedido } | null;
}

/** O painel da resposta, só para a dupla desafiada, com a mão em jogo e a mesa andando; senão null. */
export function painelDaResposta(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): PainelDaResposta | null {
  if (!podeResponder(visao)) return null;
  const pedido = visao.mao!.pedido!;
  const tentos = valorAoCorrer(pedido.valor);
  const curtos = lugaresDaDupla(pedido.dupla).map((lugar) => curtoDoLugar(visao, jogadores, lugar, letras));
  const aumentar = aumentoPossivel(visao);
  return {
    aceito: pedido.valor,
    corro: {
      dupla: pedido.dupla,
      tentos,
      nomes: curtos.join('·'),
      falado: textoLevam(nomesDaDupla(visao, jogadores, pedido.dupla), tentos),
    },
    aumentar: aumentar === null ? null : { valor: aumentar, grito: gritoDoValor(aumentar) },
  };
}

/** A faixa do pedido no alto da mesa, até a resposta ([8]): "TRUCO! · Ana · vale 3 se aceitarem". */
export interface FaixaDoPedido {
  grito: GritoDoPedido;
  /** Quem gritou (no aumentar, quem respondeu subindo), com o nome curto. */
  lugar: number;
  nome: string;
  dupla: Dupla;
  valor: number;
}

export function faixaDoPedido(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): FaixaDoPedido | null {
  const mao = visao.mao;
  if (mao === null || mao.fim !== null || mao.pedido === null) return null;
  const { quem, dupla, valor } = mao.pedido;
  return { grito: gritoDoValor(valor), lugar: quem, nome: curtoDoLugar(visao, jogadores, quem, letras), dupla, valor };
}

/* ------------------------------------------------------------------ Mão de onze e de ferro ([11], [12]) */

/** O painel da decisão da mão de onze ([11]): JOGAR · "vale 3" e CORRER · a outra dupla leva 1. */
export interface PainelDaOnze {
  /** O que a mão passa a valer jogando. */
  jogar: number;
  correr: {
    /** Quem leva o tento: a outra dupla. */
    dupla: Dupla;
    tentos: number;
    /** "Caio·Duda": os nomes curtos (a tela tira se não couberem, como no CORRO). */
    nomes: string;
    /** "Caio e Duda levam 1": o leitor de tela lê sempre os nomes. */
    falado: string;
  };
}

/** O painel da decisão, só para a dupla com 11, com a mesa andando; senão null (a primeira decisão vale pela dupla). */
export function painelDaOnze(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): PainelDaOnze | null {
  if (!podeDecidirOnze(visao)) return null;
  const outra = outraDupla(visao.mao!.decisaoOnze!);
  const curtos = lugaresDaDupla(outra).map((lugar) => curtoDoLugar(visao, jogadores, lugar, letras));
  return {
    jogar: VALE_NA_ONZE,
    correr: { dupla: outra, tentos: CORRER_DA_ONZE, nomes: curtos.join('·'), falado: textoLevam(nomesDaDupla(visao, jogadores, outra), CORRER_DA_ONZE) },
  };
}

/**
 * A mão do parceiro na decisão da mão de onze ([11]): só a dupla que decide a recebe, e só enquanto
 * decide (a visão manda `parceiro` só aí). Na ordem da mão, como a minha; null fora disso.
 */
export function maoDoParceiro(visao: VisaoDoTruco): { lugar: number; cartas: CartaDaMinhaMao[] } | null {
  const parceiro = visao.mao?.parceiro;
  if (!parceiro || visao.meuLugar === null) return null;
  return { lugar: parceiroDe(visao.meuLugar), cartas: parceiro.flatMap((carta, indice) => (carta === null ? [] : [{ indice, carta }])) };
}

/**
 * A lousa na mão de onze e na de ferro (2.9): o 11 de quem está nela ganha um círculo de giz (na de
 * ferro, 11 a 11, os dois). Fora delas, nenhum.
 */
export function onzeNaLousa(visao: VisaoDoTruco): Dupla[] {
  if (visao.mao === null || visao.mao.especial === null) return [];
  return ([0, 1] as const).filter((dupla) => visao.placar[dupla] === PONTOS_DA_MAO_DE_ONZE);
}

/** A mão de ferro: as cartas da mão continuam de costas mesmo abertas ([12]). */
export function ehMaoDeFerro(visao: VisaoDoTruco): boolean {
  return visao.mao?.especial === 'ferro';
}

/* ------------------------------------------------------------------ Fim da partida e revanche ([13]) */

/**
 * Quem jogou a partida, por lugar: no fim ([13]), os do evento `fimDaPartida` (quem deu o lugar
 * continua no título e na lousa, também para quem recarrega a tela ou chega depois); fora do fim,
 * quem está sentado.
 */
export function quemJogou(visao: VisaoDoTruco): (string | null)[] {
  const fim = visao.fase === 'fim' ? [...visao.eventos].reverse().find((e) => e.tipo === 'fimDaPartida') : undefined;
  const jogaram = fim?.tipo === 'fimDaPartida' ? fim.jogaram : undefined;
  return visao.lugares.map((l, lugar) => jogaram?.[lugar] ?? l.id);
}

/** "Ana e Bia" de cada dupla (pelo número da dupla), com os nomes inteiros; no fim, os de quem jogou. */
export function nomesDasDuplas(visao: VisaoDoTruco, jogadores: readonly Jogador[]): [string, string] {
  const ids = quemJogou(visao);
  const daDupla = (dupla: Dupla) => textoDaDupla(lugaresDaDupla(dupla).map((lugar) => nomeDe(ids[lugar] ?? null, jogadores) || '?'));
  return [daDupla(0), daDupla(1)];
}

/** "Ana·Bia" de cada dupla, com os nomes curtos (a lousa grande do fim); no fim, os de quem jogou. */
export function nomesCurtosDasDuplas(visao: VisaoDoTruco, jogadores: readonly Jogador[]): [string, string] {
  const ids = quemJogou(visao);
  const daDupla = (dupla: Dupla) => lugaresDaDupla(dupla).map((lugar) => nomeCurto(nomeDe(ids[lugar] ?? null, jogadores)) || '?').join('·');
  return [daDupla(0), daDupla(1)];
}

export interface ResumoDaPartida {
  vencedora: Dupla;
  /** "Ana e Bia venceram!" */
  titulo: string;
  /** "12 a 7", a vencedora primeiro. */
  placar: string;
  /** "14 mãos · 3 trucos aceitos". */
  resumo: string;
}

/**
 * O fim da partida ([13]): quem venceu, o placar final e a linha do resumo. `nomes`: "Ana e Bia" de
 * cada dupla (a tela guarda os de quem jogou: quem deu o lugar depois continua no título).
 */
export function resumoDaPartida(visao: VisaoDoTruco, nomes: readonly [string, string]): ResumoDaPartida | null {
  const vencedora = vencedorDaPartida(visao.placar);
  if (visao.fase !== 'fim' || vencedora === null) return null;
  return {
    vencedora,
    titulo: textoVenceram(nomes[vencedora]),
    placar: textoPlacarFinal(visao.placar[vencedora], visao.placar[outraDupla(vencedora)]),
    resumo: textoResumoDaPartida(visao.numeroDaMao, visao.trucosAceitos),
  };
}

/**
 * O botão Revanche e a linha embaixo dele ([13]): a mesma condição do Começar (4 sentados, todos ●),
 * contando os lugares vazios que a fila vai preencher com os primeiros presentes. Para quem arruma,
 * a primeira linha que vale: falta gente (nem a fila completa); sentado fora da sala (passou da
 * tolerância: "…ou use Mudar a mesa."); sentado fora há menos (a mesa espera). Para os outros, quem
 * decide.
 */
export function botaoDaRevanche(visao: VisaoDoTruco, jogadores: readonly Jogador[]): Comecar {
  if (!souAnfitriao(visao)) return { botao: false, ativo: false, linha: textoDecideARevanche(nomeDe(visao.anfitriao, jogadores)) };
  const linha = linhaDaRevanche(visao, jogadores);
  return { botao: true, ativo: linha === null, linha };
}

function linhaDaRevanche(visao: VisaoDoTruco, jogadores: readonly Jogador[]): string | null {
  const naFila = visao.fila.filter((id) => !visao.filaFora.includes(id)).length;
  const faltam = visao.lugares.filter((l) => l.id === null).length - naFila;
  if (faltam > 0) return textoFaltaGente(faltam);
  const fora = visao.lugares.find((l) => l.ausente);
  if (fora) return textoForaDaSalaNoFim(nomeDe(fora.id, jogadores));
  const saindo = visao.lugares.find((l) => l.id !== null && !conectado(l.id, jogadores));
  if (saindo) return textoEsperando(nomeDe(saindo.id, jogadores));
  return null;
}

/* ------------------------------------------------------------------ Menu da mesa ([17]) */

/**
 * Os itens do menu que dependem do papel: "Quem assiste vê as mãos" e "Encerrar partida" (este só
 * com a partida andando), os dois só para quem arruma a mesa. Os outros (Regras, Sala, Fechar)
 * todo mundo tem.
 */
export function itensDoMenu(visao: VisaoDoTruco): { verMaos: boolean; encerrar: boolean } {
  const anfitriao = souAnfitriao(visao);
  return { verMaos: anfitriao, encerrar: anfitriao && visao.fase === 'partida' };
}

/**
 * Como sair da sala ([19]): a sala não separa quem saiu de quem caiu, então o Sair manda antes uma
 * ação explícita (só uma tentativa: sem rede, ela não chega) e pede um "sim" quando importa.
 * - **Sentado, no lobby e no fim:** "Sair da sala?"; levanta (libera o lugar).
 * - **Sentado, na partida:** "Sair da mesa? O jogo para…"; não levanta (as cartas são do lugar):
 *   para os outros a pessoa fica fora e, depois da tolerância, a mesa espera ([14]).
 * - **Assistindo:** sai sem perguntar; sai da fila antes, se estava de próximo.
 */
export function comoSairDaSala(visao: VisaoDoTruco): { pergunta: string | null; antes: AcaoDoTruco | null } {
  if (visao.meuLugar !== null) {
    if (visao.fase === 'partida') return { pergunta: TEXTO_CONFIRMA_SAIR_DA_MESA, antes: null };
    return { pergunta: TEXTO_CONFIRMA_SAIR_DA_SALA, antes: { tipo: 'levantar' } };
  }
  return { pergunta: null, antes: visao.fila.includes(visao.eu) ? { tipo: 'sairDaFila' } : null };
}

/* ------------------------------------------------------------------ O reenvio que chega tarde */

/**
 * O reenvio de uma ação da mesa (as que levam o `seq`: a jogada, o grito, a resposta, a decisão da
 * onze). A jogada otimista desiste depois de 6 s sem resposta e a carta volta para a mão; se a
 * primeira chega tarde e vale, a de novo (mesmo `seq`) é recusada com "A mesa mudou.", mas a mesa
 * já mostra o que aconteceu: o aviso seria só ruído. Esta memória diz quando a recusa é essa.
 * A recusa da corrida de dois parceiros (cada um mandou uma vez) continua aparecendo.
 */
export interface MemoriaDoReenvio {
  /** Uma ação saiu agora (`agora`: o relógio deste celular, o mesmo do `em` dos avisos). */
  enviou(acao: AcaoDoTruco, agora: number): void;
  /** O aviso é a recusa do reenvio, e a mesa (`seqDaMesa`) já passou do `seq` dele: não mostrar. */
  ehRecusaDoReenvio(aviso: { mensagem: string; em: number }, seqDaMesa: number): boolean;
}

export function criarMemoriaDoReenvio(): MemoriaDoReenvio {
  let ultima: { seq: number; em: number; reenvio: boolean } | null = null;
  return {
    enviou(acao, agora) {
      if (!('seq' in acao)) return;
      ultima = { seq: acao.seq, em: agora, reenvio: ultima !== null && ultima.seq === acao.seq };
    },
    ehRecusaDoReenvio(aviso, seqDaMesa) {
      return ultima !== null && ultima.reenvio && aviso.mensagem === RECUSA_DA_MESA_MUDOU && aviso.em >= ultima.em && seqDaMesa > ultima.seq;
    },
  };
}

/* ------------------------------------------------------------------ Quem assiste ([15]) e quem senta no lugar ([14]) */

/**
 * O que segurar a área de baixo mostra a quem assiste: as 4 mãos (`'ver'`); nada, porque quem
 * arruma desligou a visão das mãos (`'desligada'`) ou é a mão de ferro (`'ferro'`, ninguém vê);
 * ou null, sem mão na mesa (entre a mão que fechou e a próxima, as mãos continuam lá).
 */
export function oQueQuemAssisteVe(visao: VisaoDoTruco): 'ver' | 'desligada' | 'ferro' | null {
  const mao = visao.mao;
  if (visao.meuLugar !== null || mao === null) return null;
  if (mao.especial === 'ferro') return 'ferro';
  return mao.maos === null ? 'desligada' : 'ver';
}

/**
 * As mãos à vista de quem assiste segurando ([15]): por lugar, as cartas que ainda estão na mão
 * (a jogada sai). null se não vê (sentado, desligada, mão de ferro, sem mão).
 */
export function maosDeQuemAssiste(visao: VisaoDoTruco): Carta[][] | null {
  const maos = visao.meuLugar === null ? visao.mao?.maos : null;
  if (!maos) return null;
  return maos.map((cartas) => cartas.filter((c): c is Carta => c !== null));
}

/** Um botão "Sentar no lugar de Duda" de quem assiste. */
export interface LugarParaSentar {
  lugar: number;
  /** O nome curto de quem está fora (o dono do lugar). */
  nome: string;
}

/**
 * Os lugares em que quem assiste pode sentar agora, na partida: os de quem está fora da sala há a
 * tolerância inteira ([14]), um botão por lugar. `destaque`: eu sou o 1º de próximo presente ("Edu,
 * a vez é sua"); os outros também podem tocar, num botão comum (qualquer um da roda pode sentar).
 */
export function lugaresParaSentar(visao: VisaoDoTruco, jogadores: readonly Jogador[], letras = LETRAS_DO_NOME_CURTO): { lugares: LugarParaSentar[]; destaque: boolean } {
  if (visao.fase !== 'partida' || visao.meuLugar !== null) return { lugares: [], destaque: false };
  const lugares = visao.podeSentar.map((lugar) => ({ lugar, nome: nomeCurtoDe(visao.lugares[lugar]?.id ?? null, jogadores, letras) }));
  return { lugares, destaque: lugares.length > 0 && visao.primeiroDaFila === visao.eu };
}

/** A pergunta antes de sentar no lugar de quem caiu: o nome do dono e o do parceiro do lugar. */
export function confirmacaoDeSentar(visao: VisaoDoTruco, jogadores: readonly Jogador[], lugar: number, letras = LETRAS_DO_NOME_CURTO): string {
  const nome = (l: number) => nomeCurtoDe(visao.lugares[l]?.id ?? null, jogadores, letras);
  return textoConfirmaSentar(nome(lugar), nome(parceiroDe(lugar)));
}

/**
 * De quais plaquinhas quem assiste pode pedir o lugar (o "Pedir o lugar" da roda da plaquinha, [16]):
 * na partida, as de quem está sentado e não está fora da sala (de quem está fora, dá para sentar
 * direto).
 */
export function podePedirOLugar(visao: VisaoDoTruco, lugar: number): boolean {
  const dono = visao.lugares[lugar];
  return visao.fase === 'partida' && visao.meuLugar === null && dono !== undefined && dono.id !== null && !dono.ausente;
}
