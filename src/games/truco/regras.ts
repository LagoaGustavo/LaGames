/**
 * Regras do Truco online (design 7.4 e 7.6), puras, no formato RegrasOnline: a sala (o Worker)
 * guarda o estado e chama `aplicar`; cada celular recebe só a sua `visao` (visao.ts).
 *
 * O motor (`motor/`) sabe Truco; aqui fica o que é da sala: lugares, duplas, anfitrião, a fila
 * "de próximo", quem pode o quê, a pausa calculada da presença (com a tolerância de saída),
 * sentar no lugar de quem caiu, pedir o lugar, revanche, eventos e o `prazo` entre mãos.
 * Relógio e sorteio só pelo contexto (`ctx.agora`, `ctx.aleatorio`).
 *
 * O `seq` (design 7.4): as jogadas (`jogar`, `pedir`, `responder`, `decidirOnze`) trazem o `seq`
 * que a tela mostrava, e um diferente do atual é recusado ("A mesa mudou."): resolve o toque
 * duplo e os dois parceiros respondendo juntos. Ele só sobe com o que muda a mão ou a fase; a
 * fila, `pedirLugar`, `manterLugar` e `verMaosEspectadores` não exigem nem mudam o `seq`.
 *
 * Os arremessos e as carinhas (etapa 10) não são ações: vão pelo canal efêmero da sala
 * (`lerEfemero` e `limiteDeEfemeros`, de arremessos.ts), sem passar por `aplicar` nem mudar a `versao`.
 */
import { AUTOR_DA_SALA, AcaoInvalida, definirRegras, type Contexto, type Jogador } from '../../core/sala/contrato';
import { LIMITE_DA_ZOEIRA, lerEfemero } from './arremessos';
import { baralhoEmbaralhado, embaralhar } from './motor/baralho';
import { CARTAS_NA_MAO, LUGARES, type Carta } from './motor/cartas';
import { JogadaInvalida, decidirOnze, jogar, novaMao, pedir, responder, type Mao } from './motor/mao';
import { marcar, novaPartida, proximoLugar, vencedorDaPartida } from './motor/placar';
import { anfitriao, conectado, esperando, filaPresente, idFora, lugarDe } from './presenca';
import {
  ESPERA_PARA_PEDIR_DE_NOVO_MS,
  EVENTOS_GUARDADOS,
  INTERVALO_ENTRE_MAOS_MS,
  RECUSA_DA_MESA_MUDOU,
  RECUSA_DE_OUTRO_LUGAR,
  TOLERANCIA_DE_SAIDA_MS,
  VERSAO,
  type AcaoDoTruco,
  type DadosDoEvento,
  type EstadoDoTruco,
  type Evento,
  type Fase,
  type MaoDaMesa,
  type PedidoDeLugar,
  type VisaoDoTruco,
} from './tipos';
import { visao } from './visao';

export { anfitriao } from './presenca';

/* ------------------------------------------------------------------ Estado inicial */

export function estadoInicial(): EstadoDoTruco {
  return {
    versao: VERSAO,
    fase: 'mesa',
    lugares: [null, null, null, null],
    deixaram: [null, null, null, null],
    sentaramNaMao: [[], [], [], []],
    fila: [],
    placar: [0, 0],
    numeroDaMao: 0,
    maoInicial: 0,
    mao: null,
    pedidoDeLugar: null,
    espectadoresVeemMaos: true,
    seq: 0,
    eventos: [],
    trucosAceitos: 0,
  };
}

/* ------------------------------------------------------------------ Validação da entrada */

function objeto(entrada: unknown): Record<string, unknown> {
  if (typeof entrada !== 'object' || entrada === null) throw new AcaoInvalida('Ação inválida.');
  return entrada as Record<string, unknown>;
}

function lugarLido(valor: unknown): number {
  if (!Number.isInteger(valor) || (valor as number) < 0 || (valor as number) >= LUGARES) throw new AcaoInvalida('Lugar inválido.');
  return valor as number;
}

function seqLido(valor: unknown): number {
  if (!Number.isInteger(valor) || (valor as number) < 0) throw new AcaoInvalida('A jogada veio sem o seq da mesa.');
  return valor as number;
}

function simOuNao(valor: unknown): boolean {
  if (typeof valor !== 'boolean') throw new AcaoInvalida('Ação inválida.');
  return valor;
}

/** Valida a forma do que veio da rede; quem pode e quando, `aplicar` confere. */
export function lerAcao(entrada: unknown): AcaoDoTruco {
  const a = objeto(entrada);
  switch (a.tipo) {
    case 'sentar':
    case 'pedirLugar':
      return { tipo: a.tipo, lugar: lugarLido(a.lugar) };
    case 'mover':
      if (typeof a.jogador !== 'string') throw new AcaoInvalida('Jogador inválido.');
      return { tipo: 'mover', jogador: a.jogador, lugar: a.lugar === null ? null : lugarLido(a.lugar) };
    case 'jogar': {
      const indice = a.indice;
      if (!Number.isInteger(indice) || (indice as number) < 0 || (indice as number) >= CARTAS_NA_MAO) throw new AcaoInvalida('Carta inválida.');
      if (a.coberta !== undefined && typeof a.coberta !== 'boolean') throw new AcaoInvalida('Ação inválida.');
      return { tipo: 'jogar', indice: indice as number, coberta: a.coberta === true, seq: seqLido(a.seq) };
    }
    case 'pedir':
      return { tipo: 'pedir', seq: seqLido(a.seq) };
    case 'responder':
      if (a.resposta !== 'aceito' && a.resposta !== 'corro' && a.resposta !== 'aumentar') throw new AcaoInvalida('Resposta inválida.');
      return { tipo: 'responder', resposta: a.resposta, seq: seqLido(a.seq) };
    case 'decidirOnze':
      return { tipo: 'decidirOnze', jogar: simOuNao(a.jogar), seq: seqLido(a.seq) };
    case 'verMaosEspectadores':
      return { tipo: 'verMaosEspectadores', ver: simOuNao(a.ver) };
    case 'levantar':
    case 'sortearDuplas':
    case 'entrarNaFila':
    case 'sairDaFila':
    case 'comecar':
    case 'cederLugar':
    case 'manterLugar':
    case 'revanche':
    case 'mudarMesa':
    case 'encerrar':
    case 'prazo':
      return { tipo: a.tipo };
    default:
      throw new AcaoInvalida('Ação desconhecida.');
  }
}

/* ------------------------------------------------------------------ Auxiliares */

/** As recusas do motor (`JogadaInvalida`) chegam ao celular como `AcaoInvalida`; um erro de verdade continua erro. */
function peloMotor<T>(fazer: () => T): T {
  try {
    return fazer();
  } catch (erro) {
    if (erro instanceof JogadaInvalida) throw new AcaoInvalida(erro.message);
    throw erro;
  }
}

function exigirFase(estado: EstadoDoTruco, fase: Fase, mensagem: string): void {
  if (estado.fase !== fase) throw new AcaoInvalida(mensagem);
}

function exigirAnfitriao(ctx: Contexto): void {
  if (anfitriao(ctx.jogadores, ctx.agora) !== ctx.autor) throw new AcaoInvalida('Só quem arruma a mesa pode fazer isso.');
}

function comTroca<T>(lista: readonly T[], indice: number, valor: T): T[] {
  return lista.map((v, i) => (i === indice ? valor : v));
}

/** Acrescenta eventos (com o `seq` que o estado fica tendo) e guarda só os últimos. */
function comEventos(eventos: readonly Evento[], novos: readonly DadosDoEvento[], seq: number, agora: number): Evento[] {
  let n = eventos.length > 0 ? eventos[eventos.length - 1].n : 0;
  const todos = [...eventos, ...novos.map((dados): Evento => ({ ...dados, n: ++n, seq, em: agora }))];
  return todos.slice(-EVENTOS_GUARDADOS);
}

/** Começar e revanche: 4 sentados, todos ● (quem está fora, mesmo na tolerância, segura a mesa). */
function exigirMesaPronta(lugares: readonly (string | null)[], jogadores: readonly Jogador[]): void {
  const vazios = lugares.filter((id) => id === null).length;
  if (vazios === 1) throw new AcaoInvalida('Falta 1 pessoa na mesa.');
  if (vazios > 1) throw new AcaoInvalida(`Faltam ${vazios} pessoas na mesa.`);
  if (lugares.some((id) => !conectado(id as string, jogadores))) throw new AcaoInvalida('Esperando todo mundo da mesa estar na sala.');
}

/* ------------------------------------------------------------------ Mesa de arrumar, lugares e fila */

function sentar(estado: EstadoDoTruco, lugar: number, ctx: Contexto): EstadoDoTruco {
  const { autor } = ctx;
  if (lugarDe(estado, autor) !== null) throw new AcaoInvalida('Você já está na mesa.');
  const dono = estado.lugares[lugar];
  const lugares = comTroca(estado.lugares, lugar, autor);
  const fila = estado.fila.filter((id) => id !== autor);
  if (estado.fase === 'mesa') {
    if (dono !== null) throw new AcaoInvalida('Esse lugar já tem gente.');
    return { ...estado, lugares, deixaram: comTroca(estado.deixaram, lugar, null), fila };
  }
  if (estado.fase === 'fim') throw new AcaoInvalida('Na revanche, o lugar vago vai para quem está de próximo.');
  // Na partida, só no lugar de quem está fora (passou da tolerância). As cartas são do lugar.
  if (!idFora(dono as string, ctx.jogadores, ctx.agora)) throw new AcaoInvalida(lugarComDono(estado, lugar, dono as string, ctx.jogadores));
  exigirSemOutroLugarNaMao(estado, autor, lugar);
  const seq = estado.seq + 1;
  // Quem perdeu este lugar voltando para ele: "Olha quem voltou" ([14]). Senão, quem perdeu o lugar
  // continua sendo o primeiro (a Duda, mesmo que o Edu, no lugar dela, também caia).
  const volta = estado.deixaram[lugar] === autor;
  return {
    ...estado,
    lugares,
    deixaram: comTroca(estado.deixaram, lugar, volta ? null : (estado.deixaram[lugar] ?? dono)),
    sentaramNaMao: comQuemSentou(estado, lugar, autor),
    fila,
    pedidoDeLugar: pedidoQueContinua(estado.pedidoDeLugar, lugar, autor),
    seq,
    eventos: comEventos(estado.eventos, [{ tipo: 'sentou', lugar, quem: autor, saiu: dono, volta }], seq, ctx.agora),
  };
}

/**
 * Por que não dá para sentar no lugar de `dono`, que está na sala. Dois tocando "Sentar no lugar
 * de Duda" ao mesmo tempo: o primeiro vale e o outro fica sabendo quem sentou ([14], "Edu já
 * sentou."). Quem só está na tolerância continua dono do lugar.
 */
function lugarComDono(estado: EstadoDoTruco, lugar: number, dono: string, jogadores: readonly Jogador[]): string {
  const sentou = estado.eventos.some((e) => e.tipo === 'sentou' && e.lugar === lugar && e.quem === dono);
  if (!sentou) return 'Só dá para sentar no lugar de quem está fora da sala.';
  // Quem não está fora está na lista da sala.
  return `${(jogadores.find((j) => j.id === dono) as Jogador).nome} já sentou.`;
}

/**
 * Quem teve outro lugar nesta mão (deu o lugar, ou o perdeu ao cair) viu as cartas dele, e na onze
 * também as do parceiro. Com "Quem assiste vê as mãos" desligado, quem assiste não sabe mão nenhuma
 * (7.5): essa pessoa só senta (ou pede) outro lugar na próxima mão; voltar para o próprio lugar
 * continua valendo. Com a opção ligada, quem assiste já vê as 4 mãos: o risco aceito na decisão 10b.
 */
function exigirSemOutroLugarNaMao(estado: EstadoDoTruco, autor: string, lugar: number): void {
  if (estado.espectadoresVeemMaos || estado.mao === null) return;
  const teveOutro = (estado.sentaramNaMao ?? []).some((ids, l) => l !== lugar && ids.includes(autor));
  if (teveOutro) throw new AcaoInvalida(RECUSA_DE_OUTRO_LUGAR);
}

/** `sentaramNaMao` com `quem` no `lugar` (uma vez só). */
function comQuemSentou(estado: EstadoDoTruco, lugar: number, quem: string): string[][] {
  const sentaram = estado.sentaramNaMao ?? estado.lugares.map(() => []);
  return sentaram.map((ids, l) => (l === lugar && !ids.includes(quem) ? [...ids, quem] : ids));
}

/** Um pedido de lugar perde o sentido se o lugar trocou de dono ou se quem pediu sentou. */
function pedidoQueContinua(pedido: PedidoDeLugar | null, lugar: number, quemSentou: string): PedidoDeLugar | null {
  return pedido !== null && pedido.lugar !== lugar && pedido.quem !== quemSentou ? pedido : null;
}

function levantar(estado: EstadoDoTruco, autor: string): EstadoDoTruco {
  if (estado.fase === 'partida') throw new AcaoInvalida('Na partida ninguém levanta: as cartas são do lugar.');
  const lugar = lugarDe(estado, autor);
  if (lugar === null) throw new AcaoInvalida('Você não está na mesa.');
  return { ...estado, lugares: comTroca(estado.lugares, lugar, null), deixaram: comTroca(estado.deixaram, lugar, autor) };
}

/** O anfitrião troca, move ou manda assistir (`lugar` null). Quem estava no lugar vai para o de quem veio. */
function mover(estado: EstadoDoTruco, jogador: string, para: number | null, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'mesa', 'Só dá para mudar os lugares na mesa de arrumar.');
  if (!ctx.jogadores.some((j) => j.id === jogador)) throw new AcaoInvalida('Essa pessoa não está na sala.');
  const de = lugarDe(estado, jogador);
  if (para === de) throw new AcaoInvalida(de === null ? 'Essa pessoa já está assistindo.' : 'Essa pessoa já está nesse lugar.');
  const lugares = [...estado.lugares];
  const deixaram = [...estado.deixaram];
  if (para === null) {
    lugares[de as number] = null;
    deixaram[de as number] = jogador;
  } else {
    const outro = lugares[para];
    lugares[para] = jogador;
    deixaram[para] = null;
    // Troca: quem estava no lugar vai para o de quem veio (ou assistir, se quem veio assistia).
    if (de !== null) {
      lugares[de] = outro;
      if (outro === null) deixaram[de] = jogador;
    }
  }
  return { ...estado, lugares, deixaram, fila: estado.fila.filter((id) => !lugares.includes(id)) };
}

function sortearDuplas(estado: EstadoDoTruco, aleatorio: () => number): EstadoDoTruco {
  exigirFase(estado, 'mesa', 'Só dá para sortear as duplas na mesa de arrumar.');
  if (estado.lugares.includes(null)) throw new AcaoInvalida('Sortear duplas só com 4 na mesa.');
  return { ...estado, lugares: embaralhar(estado.lugares, aleatorio) };
}

function entrarNaFila(estado: EstadoDoTruco, autor: string): EstadoDoTruco {
  if (lugarDe(estado, autor) !== null) throw new AcaoInvalida('Você já está na mesa.');
  if (estado.fila.includes(autor)) throw new AcaoInvalida('Você já está de próximo.');
  return { ...estado, fila: [...estado.fila, autor] };
}

function sairDaFila(estado: EstadoDoTruco, autor: string): EstadoDoTruco {
  if (!estado.fila.includes(autor)) throw new AcaoInvalida('Você não está de próximo.');
  return { ...estado, fila: estado.fila.filter((id) => id !== autor) };
}

/* ------------------------------------------------------------------ Pedir, ceder e manter o lugar */

function pedirLugar(estado: EstadoDoTruco, lugar: number, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'partida', 'Só dá para pedir o lugar com a partida andando.');
  const { autor, agora } = ctx;
  if (lugarDe(estado, autor) !== null) throw new AcaoInvalida('Você já está na mesa.');
  exigirSemOutroLugarNaMao(estado, autor, lugar);
  const atual = estado.pedidoDeLugar;
  // Um pedido sem resposta segura os outros, menos o de quem já saiu da sala (passou da tolerância):
  // ele não pode mais receber o lugar e não deixaria ninguém pedir até o dono responder.
  if (atual !== null && atual.quem !== autor && atual.recusadoEm === null && !idFora(atual.quem, ctx.jogadores, agora)) {
    throw new AcaoInvalida('Já tem um pedido de lugar esperando resposta.');
  }
  if (atual !== null && atual.quem === autor && atual.recusadoEm !== null && agora - atual.recusadoEm < ESPERA_PARA_PEDIR_DE_NOVO_MS) {
    throw new AcaoInvalida('Espere um pouco para pedir de novo.');
  }
  return { ...estado, pedidoDeLugar: { quem: autor, lugar, recusadoEm: null } };
}

/** O pedido aberto para o lugar de `autor` (quem está sentado nele é quem responde). */
function pedidoParaMim(estado: EstadoDoTruco, autor: string): PedidoDeLugar {
  const pedido = estado.pedidoDeLugar;
  if (pedido === null || pedido.recusadoEm !== null || estado.lugares[pedido.lugar] !== autor) throw new AcaoInvalida('Ninguém pediu o seu lugar.');
  return pedido;
}

function cederLugar(estado: EstadoDoTruco, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'partida', 'Ninguém pediu o seu lugar.');
  const pedido = pedidoParaMim(estado, ctx.autor);
  if (!conectado(pedido.quem, ctx.jogadores)) throw new AcaoInvalida('Quem pediu o lugar não está na sala agora.');
  // O pedido pode ser de antes de o anfitrião desligar a visão de quem assiste.
  exigirSemOutroLugarNaMao(estado, pedido.quem, pedido.lugar);
  const seq = estado.seq + 1;
  // Devolveu a quem tinha perdido o lugar: "Olha quem voltou" ([14]); senão, "Duda B entrou no lugar
  // de Edu", e quem perdeu o lugar continua podendo pedi-lo de volta. Quem dá o lugar não o perdeu.
  const volta = estado.deixaram[pedido.lugar] === pedido.quem;
  return {
    ...estado,
    lugares: comTroca(estado.lugares, pedido.lugar, pedido.quem),
    deixaram: volta ? comTroca(estado.deixaram, pedido.lugar, null) : estado.deixaram,
    sentaramNaMao: comQuemSentou(estado, pedido.lugar, pedido.quem),
    fila: estado.fila.filter((id) => id !== pedido.quem),
    pedidoDeLugar: null,
    seq,
    eventos: comEventos(estado.eventos, [{ tipo: 'sentou', lugar: pedido.lugar, quem: pedido.quem, saiu: ctx.autor, volta }], seq, ctx.agora),
  };
}

function manterLugar(estado: EstadoDoTruco, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'partida', 'Ninguém pediu o seu lugar.');
  const pedido = pedidoParaMim(estado, ctx.autor);
  return { ...estado, pedidoDeLugar: { quem: pedido.quem, lugar: pedido.lugar, recusadoEm: ctx.agora } };
}

/* ------------------------------------------------------------------ Partida */

/** Dá uma mão nova (embaralha a cada mão); `antes`: eventos que vêm antes do `deu`. */
function darMao(estado: EstadoDoTruco, lugarDoMao: number, numeroDaMao: number, ctx: Contexto, antes: DadosDoEvento[]): EstadoDoTruco {
  const mao = novaMao(baralhoEmbaralhado(ctx.aleatorio), lugarDoMao, estado.placar);
  const novos: DadosDoEvento[] = [...antes, { tipo: 'deu' }];
  if (mao.especial === 'ferro') novos.push({ tipo: 'ferro' });
  if (mao.decisaoOnze !== null) novos.push({ tipo: 'onze', dupla: mao.decisaoOnze });
  const seq = estado.seq + 1;
  return {
    ...estado,
    fase: 'partida',
    maoInicial: lugarDoMao,
    numeroDaMao,
    mao: { ...mao, fechouEm: null },
    sentaramNaMao: estado.lugares.map((id) => (id === null ? [] : [id])),
    seq,
    eventos: comEventos(estado.eventos, novos, seq, ctx.agora),
  };
}

/** Começo de partida (e revanche): placar zerado, o mão sorteado, a primeira mão dada. Ninguém sentava antes de ninguém. */
function iniciarPartida(estado: EstadoDoTruco, ctx: Contexto, antes: DadosDoEvento[]): EstadoDoTruco {
  const { mao } = novaPartida(ctx.aleatorio);
  const deixaram = estado.lugares.map(() => null);
  return darMao({ ...estado, deixaram, placar: [0, 0], trucosAceitos: 0, pedidoDeLugar: null }, mao, 1, ctx, antes);
}

function comecar(estado: EstadoDoTruco, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'mesa', 'A partida já começou.');
  exigirMesaPronta(estado.lugares, ctx.jogadores);
  return iniciarPartida(estado, ctx, []);
}

/**
 * Revanche: mesmos lugares e duplas; os lugares vazios recebem os primeiros presentes da fila
 * (cada um com um `sentou`). Sentado fora nunca é trocado sozinho: a revanche fica recusada.
 */
function revanche(estado: EstadoDoTruco, ctx: Contexto): EstadoDoTruco {
  exigirFase(estado, 'fim', 'A revanche é no fim da partida.');
  const presentes = filaPresente(estado, ctx.jogadores);
  const lugares = [...estado.lugares];
  const deixaram = [...estado.deixaram];
  const sentaram: DadosDoEvento[] = [];
  lugares.forEach((id, lugar) => {
    const quem = presentes[sentaram.length];
    if (id !== null || quem === undefined) return;
    lugares[lugar] = quem;
    sentaram.push({ tipo: 'sentou', lugar, quem, saiu: deixaram[lugar] });
    deixaram[lugar] = null;
  });
  exigirMesaPronta(lugares, ctx.jogadores);
  return iniciarPartida({ ...estado, lugares, deixaram, fila: estado.fila.filter((id) => !lugares.includes(id)) }, ctx, sentaram);
}

/** Volta à mesa de arrumar com placar zerado (Mudar a mesa, no fim; Encerrar, no meio). */
function paraAMesa(estado: EstadoDoTruco, ctx: Contexto, novos: DadosDoEvento[]): EstadoDoTruco {
  const seq = estado.seq + 1;
  return {
    ...estado,
    fase: 'mesa',
    placar: [0, 0],
    numeroDaMao: 0,
    mao: null,
    pedidoDeLugar: null,
    trucosAceitos: 0,
    seq,
    eventos: comEventos(estado.eventos, novos, seq, ctx.agora),
  };
}

function verMaosEspectadores(estado: EstadoDoTruco, ver: boolean, agora: number): EstadoDoTruco {
  if (ver === estado.espectadoresVeemMaos) throw new AcaoInvalida(ver ? 'Quem assiste já vê as mãos.' : 'Quem assiste já não vê as mãos.');
  return {
    ...estado,
    espectadoresVeemMaos: ver,
    eventos: comEventos(estado.eventos, [{ tipo: 'visaoDosEspectadores', ver }], estado.seq, agora),
  };
}

type Jogada = Extract<AcaoDoTruco, { tipo: 'jogar' | 'pedir' | 'responder' | 'decidirOnze' }>;

/** As jogadas da mão: só de quem está sentado, sem pausa, com o `seq` de agora; o resto o motor confere. */
function jogada(estado: EstadoDoTruco, acao: Jogada, ctx: Contexto): EstadoDoTruco {
  const atual = estado.mao;
  if (estado.fase !== 'partida' || atual === null) throw new AcaoInvalida('Não há mão em jogo.');
  const lugar = lugarDe(estado, ctx.autor);
  if (lugar === null) throw new AcaoInvalida('Você está assistindo.');
  if (esperando(estado, ctx.jogadores, ctx.agora).length > 0) throw new AcaoInvalida('A mesa está esperando quem saiu.');
  if (acao.seq !== estado.seq) throw new AcaoInvalida(RECUSA_DA_MESA_MUDOU);
  const placar = estado.placar;
  const novos: DadosDoEvento[] = [];
  let mao: Mao;
  let trucosAceitos = estado.trucosAceitos;
  switch (acao.tipo) {
    case 'jogar': {
      mao = peloMotor(() => jogar(atual, lugar, acao.indice, acao.coberta));
      const carta = atual.maos[lugar][acao.indice] as Carta;
      novos.push({ tipo: 'jogou', lugar, carta, coberta: acao.coberta });
      const vaza = mao.vazas[atual.vazas.length - 1];
      if (vaza.vencedor !== null) novos.push({ tipo: 'vaza', vencedor: vaza.vencedor });
      break;
    }
    case 'pedir':
      mao = peloMotor(() => pedir(atual, lugar, placar));
      novos.push({ tipo: 'pediu', lugar, valor: (mao.pedido as NonNullable<Mao['pedido']>).valor });
      break;
    case 'responder':
      mao = peloMotor(() => responder(atual, lugar, acao.resposta, placar));
      // Subir também aceita o pedido de antes: conta como truco aceito.
      if (acao.resposta !== 'corro') trucosAceitos++;
      if (acao.resposta === 'aumentar') novos.push({ tipo: 'pediu', lugar, valor: (mao.pedido as NonNullable<Mao['pedido']>).valor });
      else novos.push({ tipo: 'respondeu', lugar, resposta: acao.resposta });
      break;
    case 'decidirOnze':
      mao = peloMotor(() => decidirOnze(atual, lugar, acao.jogar));
      novos.push({ tipo: 'decidiu', lugar, jogar: acao.jogar });
      break;
  }
  let novoPlacar = estado.placar;
  let fechouEm = atual.fechouEm;
  if (mao.fim !== null) {
    const [azul, laranja] = marcar(placar, mao.fim);
    novoPlacar = [azul, laranja];
    fechouEm = ctx.agora;
    novos.push({ tipo: 'fimDaMao', vencedor: mao.fim.vencedor, tentos: mao.fim.tentos });
  }
  const seq = estado.seq + 1;
  const nova: MaoDaMesa = { ...mao, fechouEm };
  return { ...estado, placar: novoPlacar, mao: nova, trucosAceitos, seq, eventos: comEventos(estado.eventos, novos, seq, ctx.agora) };
}

/** Quando a sala deve dar a próxima mão (ou fechar a partida): o intervalo depois de a mão fechar. */
export function prazoDaMesa(estado: EstadoDoTruco): number | null {
  if (estado.fase !== 'partida' || estado.mao === null || estado.mao.fechouEm === null) return null;
  return estado.mao.fechouEm + INTERVALO_ENTRE_MAOS_MS;
}

/** O alarme da sala: a próxima mão, com o mão girando; com 12, o fim da partida. Idempotente. */
function prazoChegou(estado: EstadoDoTruco, ctx: Contexto): EstadoDoTruco {
  if (ctx.autor !== AUTOR_DA_SALA) throw new AcaoInvalida('Só a sala dá as cartas.');
  const quando = prazoDaMesa(estado);
  if (quando === null || ctx.agora < quando) throw new AcaoInvalida('Ainda não é hora da próxima mão.');
  const vencedor = vencedorDaPartida(estado.placar);
  if (vencedor === null) return darMao(estado, proximoLugar(estado.maoInicial), estado.numeroDaMao + 1, ctx, []);
  const seq = estado.seq + 1;
  return {
    ...estado,
    fase: 'fim',
    mao: null,
    pedidoDeLugar: null,
    seq,
    eventos: comEventos(estado.eventos, [{ tipo: 'fimDaPartida', vencedor, jogaram: [...estado.lugares] }], seq, ctx.agora),
  };
}

/* ------------------------------------------------------------------ Aplicar */

function aplicar(estado: EstadoDoTruco, acao: AcaoDoTruco, ctx: Contexto): EstadoDoTruco {
  if (acao.tipo === 'prazo') return prazoChegou(estado, ctx);
  // Todo o resto é de alguém da sala (a própria sala só dá as cartas).
  if (!ctx.jogadores.some((j) => j.id === ctx.autor)) throw new AcaoInvalida('Entre na sala primeiro.');
  switch (acao.tipo) {
    case 'sentar':
      return sentar(estado, acao.lugar, ctx);
    case 'levantar':
      return levantar(estado, ctx.autor);
    case 'entrarNaFila':
      return entrarNaFila(estado, ctx.autor);
    case 'sairDaFila':
      return sairDaFila(estado, ctx.autor);
    case 'jogar':
    case 'pedir':
    case 'responder':
    case 'decidirOnze':
      return jogada(estado, acao, ctx);
    case 'pedirLugar':
      return pedirLugar(estado, acao.lugar, ctx);
    case 'cederLugar':
      return cederLugar(estado, ctx);
    case 'manterLugar':
      return manterLugar(estado, ctx);
  }
  // Daqui para baixo, só o anfitrião.
  exigirAnfitriao(ctx);
  switch (acao.tipo) {
    case 'mover':
      return mover(estado, acao.jogador, acao.lugar, ctx);
    case 'sortearDuplas':
      return sortearDuplas(estado, ctx.aleatorio);
    case 'comecar':
      return comecar(estado, ctx);
    case 'revanche':
      return revanche(estado, ctx);
    case 'mudarMesa':
      exigirFase(estado, 'fim', 'Mudar a mesa é no fim da partida.');
      return paraAMesa(estado, ctx, []);
    case 'encerrar':
      exigirFase(estado, 'partida', 'Não há partida para encerrar.');
      return paraAMesa(estado, ctx, [{ tipo: 'encerrada' }]);
    case 'verMaosEspectadores':
      return verMaosEspectadores(estado, acao.ver, ctx.agora);
  }
}

export const regrasDoTruco = definirRegras<EstadoDoTruco, AcaoDoTruco, VisaoDoTruco>({
  inicial: estadoInicial,
  lerAcao,
  aplicar,
  visao,
  prazo: prazoDaMesa,
  lerEfemero,
  limiteDeEfemeros: LIMITE_DA_ZOEIRA,
  presencaImporta: true,
  toleranciaDeSaidaMs: TOLERANCIA_DE_SAIDA_MS,
});
