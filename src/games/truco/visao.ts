/**
 * O que cada um vê do Truco (design 7.5): a ÚNICA saída do estado. A visão é construída campo a
 * campo, nunca `{ ...estado }` escondendo depois (é assim que um campo novo vaza sem ninguém
 * perceber); o teste "nunca vaza" (visao.test.ts) confere milhares de partidas sorteadas.
 *
 * - Sentado: a própria mão (na mão de ferro, nem ela: só as posições, viradas), a mesa aberta, a
 *   vira e, na decisão da mão de onze, a mão do parceiro. Nunca `maos`.
 * - Sem lugar (quem assiste): as 4 mãos, só com `espectadoresVeemMaos` e fora da mão de ferro.
 * - Carta coberta: a face só para o lugar que a jogou e para quem assiste vendo as mãos.
 * - O `monte` nunca sai. Os `jogou` de mãos anteriores também não (a mesa é a da mão atual).
 */
import type { Jogador } from '../../core/sala/contrato';
import type { Carta } from './motor/cartas';
import { VALE_NA_ONZE, restantes } from './motor/mao';
import { duplaDe, parceiroDe } from './motor/placar';
import { anfitriao, conectado, esperando, estaFora, filaPresente, idFora, lugarDe } from './presenca';
import { EVENTOS_NA_VISAO, type EstadoDoTruco, type Evento, type EventoVisivel, type JogadaVisivel, type MaoDaMesa, type MaoVisivel, type VisaoDoTruco } from './tipos';

/** O que o Truco mostra a `para` (id da sala). `agora`: relógio da sala, para a tolerância de saída. */
export function visao(estado: EstadoDoTruco, para: string, jogadores: readonly Jogador[], agora?: number): VisaoDoTruco {
  const meuLugar = lugarDe(estado, para);
  // Quem assiste vê as mãos: sem lugar, com a opção ligada e fora da mão de ferro.
  const veAsMaos = meuLugar === null && estado.espectadoresVeemMaos && estado.mao?.especial !== 'ferro';
  return {
    eu: para,
    meuLugar,
    anfitriao: anfitriao(jogadores, agora),
    fase: estado.fase,
    placar: [estado.placar[0], estado.placar[1]],
    numeroDaMao: estado.numeroDaMao,
    maoInicial: estado.maoInicial,
    seq: estado.seq,
    fila: [...estado.fila],
    lugares: estado.lugares.map((id) => ({ id, ausente: id !== null && idFora(id, jogadores, agora) })),
    mao: estado.mao === null ? null : maoVisivel(estado.mao, meuLugar, veAsMaos),
    assistindo: jogadores.filter((j) => !estado.lugares.includes(j.id) && !estaFora(j, agora)).map((j) => j.id),
    espectadoresVeemMaos: estado.espectadoresVeemMaos,
    esperando: esperando(estado, jogadores, agora),
    podeSentar: meuLugar === null ? podeSentar(estado, jogadores, agora) : [],
    primeiroDaFila: filaPresente(estado, jogadores)[0] ?? null,
    filaFora: estado.fila.filter((id) => !conectado(id, jogadores)),
    pedidoDeLugar:
      estado.pedidoDeLugar === null
        ? null
        : { quem: estado.pedidoDeLugar.quem, lugar: estado.pedidoDeLugar.lugar, recusadoEm: estado.pedidoDeLugar.recusadoEm },
    // Só o da partida: na mesa de arrumar e no fim, `deixaram` é de quem deixou o lugar vazio.
    sentavaAntes: estado.deixaram.map((id) => (estado.fase === 'partida' ? id : null)),
    eventos: eventosVisiveis(estado, meuLugar, veAsMaos),
    trucosAceitos: estado.trucosAceitos,
  };
}

/** Para quem assiste: na mesa de arrumar, os lugares vazios; na partida, os de quem está fora. */
function podeSentar(estado: EstadoDoTruco, jogadores: readonly Jogador[], agora: number | undefined): number[] {
  if (estado.fase === 'mesa') return estado.lugares.flatMap((id, lugar) => (id === null ? [lugar] : []));
  return esperando(estado, jogadores, agora);
}

function maoVisivel(mao: MaoDaMesa, meuLugar: number | null, veAsMaos: boolean): MaoVisivel {
  const veCoberta = (lugar: number) => lugar === meuLugar || veAsMaos;
  return {
    vira: mao.vira,
    vez: mao.vez,
    valor: mao.decisaoOnze === null ? mao.valor : VALE_NA_ONZE,
    pedido: mao.pedido === null ? null : { valor: mao.pedido.valor, dupla: mao.pedido.dupla, quem: mao.pedido.quem, voltaPara: mao.pedido.voltaPara },
    podeAumentar: mao.podeAumentar,
    especial: mao.especial,
    decisaoOnze: mao.decisaoOnze,
    fim: mao.fim === null ? null : { vencedor: mao.fim.vencedor, tentos: mao.fim.tentos, motivo: mao.fim.motivo },
    fechouEm: mao.fechouEm,
    vazas: mao.vazas.map((vaza) => ({
      abriu: vaza.abriu,
      jogadas: vaza.jogadas.map((j) => jogadaVisivel(j.lugar, j.carta, j.coberta, veCoberta)),
      vencedor: vaza.vencedor,
    })),
    minhas: meuLugar === null ? null : minhas(mao, meuLugar),
    parceiro: meuLugar !== null && mao.decisaoOnze === duplaDe(meuLugar) ? [...mao.maos[parceiroDe(meuLugar)]] : null,
    maos: veAsMaos ? mao.maos.map((cartas) => [...cartas]) : null,
    restantes: restantes(mao),
  };
}

/** A mão de quem está sentado. Mão de ferro: às cegas de verdade, as cartas nem chegam ao celular. */
function minhas(mao: MaoDaMesa, lugar: number): MaoVisivel['minhas'] {
  const cartas = mao.maos[lugar];
  if (mao.especial === 'ferro') return { viradas: cartas.flatMap((carta, posicao) => (carta === null ? [] : [posicao])) };
  return [...cartas];
}

function jogadaVisivel(lugar: number, carta: Carta, coberta: boolean, veCoberta: (lugar: number) => boolean): JogadaVisivel {
  return { lugar, carta: coberta && !veCoberta(lugar) ? null : carta, coberta };
}

/**
 * Os eventos, campo a campo, só os últimos `EVENTOS_NA_VISAO` (a mensagem fica em até 2 KB,
 * design 7.9). O `jogou` só o da última jogada (o do `seq` de agora, da mão atual): a carta das
 * jogadas de antes já está nas vazas da mão, e o evento só serve ao voo da carta que acabou de
 * sair (os de mãos anteriores, ou de quando não há mão, nunca: a mesa já foi recolhida); o
 * coberto, com a face só para quem pode vê-la. No fim da partida, o `fimDaPartida` vai sempre,
 * mesmo que outros eventos (a fila sentando, a visão das mãos ligando e desligando) o empurrem
 * para fora dos últimos.
 */
function eventosVisiveis(estado: EstadoDoTruco, meuLugar: number | null, veAsMaos: boolean): EventoVisivel[] {
  let inicioDaMao = 0;
  estado.eventos.forEach((evento, i) => {
    if (evento.tipo === 'deu') inicioDaMao = i;
  });
  const veCoberta = (lugar: number) => lugar === meuLugar || veAsMaos;
  const daUltimaJogada = (evento: Evento, i: number) => estado.mao !== null && i >= inicioDaMao && evento.seq === estado.seq;
  const todos = estado.eventos.filter((evento, i) => evento.tipo !== 'jogou' || daUltimaJogada(evento, i));
  const ultimos = todos.slice(-EVENTOS_NA_VISAO);
  const fim = estado.fase === 'fim' ? [...todos].reverse().find((e) => e.tipo === 'fimDaPartida') : undefined;
  const escolhidos = fim && !ultimos.includes(fim) ? [fim, ...ultimos.slice(1)] : ultimos;
  return escolhidos.map((evento): EventoVisivel => {
    if (evento.tipo !== 'jogou') return copiaDoEvento(evento);
    return { n: evento.n, seq: evento.seq, em: evento.em, tipo: 'jogou', ...jogadaVisivel(evento.lugar, evento.carta, evento.coberta, veCoberta) };
  });
}

function copiaDoEvento(evento: Exclude<Evento, { tipo: 'jogou' }>): EventoVisivel {
  const { n, seq, em } = evento;
  switch (evento.tipo) {
    case 'deu':
    case 'ferro':
    case 'encerrada':
      return { n, seq, em, tipo: evento.tipo };
    case 'pediu':
      return { n, seq, em, tipo: 'pediu', lugar: evento.lugar, valor: evento.valor };
    case 'respondeu':
      return { n, seq, em, tipo: 'respondeu', lugar: evento.lugar, resposta: evento.resposta };
    case 'vaza':
      return { n, seq, em, tipo: 'vaza', vencedor: evento.vencedor };
    case 'fimDaMao':
      return { n, seq, em, tipo: 'fimDaMao', vencedor: evento.vencedor, tentos: evento.tentos };
    case 'onze':
      return { n, seq, em, tipo: 'onze', dupla: evento.dupla };
    case 'decidiu':
      return { n, seq, em, tipo: 'decidiu', lugar: evento.lugar, jogar: evento.jogar };
    case 'sentou':
      // `volta` só quando vale (as salas gravadas antes da etapa 9 não têm o campo).
      return { n, seq, em, tipo: 'sentou', lugar: evento.lugar, quem: evento.quem, saiu: evento.saiu, ...(evento.volta ? { volta: true } : {}) };
    case 'fimDaPartida':
      // Uma sala gravada antes de o evento guardar quem jogou chega sem `jogaram` (a tela usa quem está sentado).
      return { n, seq, em, tipo: 'fimDaPartida', vencedor: evento.vencedor, jogaram: [...(evento.jogaram ?? [])] };
    case 'visaoDosEspectadores':
      return { n, seq, em, tipo: 'visaoDosEspectadores', ver: evento.ver };
  }
}
