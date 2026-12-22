import { describe, expect, it } from 'vitest';
import type { Jogador } from '../../core/sala/contrato';
import {
  JANELA_DO_TOQUE_DUPLO_MS,
  POSICOES,
  VAZA_NA_MESA_MS,
  anuncioDaMesa,
  botaoDaFila,
  botaoDaRevanche,
  botoesPossiveis,
  cabeOLeque,
  cartasNaMesa,
  chaveDaMao,
  chipDoValor,
  comecar,
  comoSairDaSala,
  confirmacaoDeSentar,
  criarFiltroDeToqueDuplo,
  criarMemoriaDoReenvio,
  duplaDaEsquerda,
  ehManilha,
  ehMaoDeFerro,
  ehMinhaVez,
  faixaDoPedido,
  filaVisivel,
  fimDoAnuncio,
  gritoDoBotao,
  itensDoMenu,
  linhaDaVez,
  lugarDeBaixo,
  lugarNaPosicao,
  lugarVago,
  lugaresGanhando,
  lugaresParaSentar,
  maoDoParceiro,
  maosDeQuemAssiste,
  marcadoresDasVazas,
  minhaMao,
  minhasCartas,
  motivoParaNaoJogar,
  nomeCurtoDe,
  nomesCurtosDaDupla,
  nomesDaDupla,
  nomesCurtosDasDuplas,
  nomesDasDuplas,
  oQueQuemAssisteVe,
  onzeNaLousa,
  painelDaOnze,
  painelDaResposta,
  podePedirOLugar,
  podeSerMovido,
  posicaoNaTela,
  possoJogarCoberta,
  postoDaManilha,
  quemJogou,
  resumoDaPartida,
  semConexao,
  textoDaLinhaDaVez,
  tituloDaVaza,
  vazaMaisPerto,
  vazaNaMesa,
  vazaRecemFechada,
} from './consultas';
import { mulberry32 } from './motor/baralho';
import { BARALHO, type Carta } from './motor/cartas';
import { estadoInicial, regrasDoTruco } from './regras';
import { TOLERANCIA_DE_SAIDA_MS, type EstadoDoTruco, type VisaoDoTruco } from './tipos';

/**
 * As consultas das telas (plano da Fase 5, etapa 5), sobre visões de verdade: o estado anda pelas
 * regras e cada um vê a sua visão. A mesa: j1 Ana (lugar 0) e j3 Bia (2), dupla azul; j2 Caio (1)
 * e j4 Duda (3), dupla laranja; j5 Edu e j6 Fabi assistem. Ana criou a sala: arruma a mesa.
 */
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu', 'Fabi'];
const INICIO = 1_000_000;
const CODIGO = '4821';

class Sala {
  estado: EstadoDoTruco = estadoInicial();
  agora = INICIO;
  jogadores: Jogador[];
  aleatorio = mulberry32(11);

  constructor(pessoas = 6) {
    this.jogadores = NOMES.slice(0, pessoas).map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  }

  agir(autor: string, acao: unknown): this {
    this.estado = regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), {
      autor,
      jogadores: this.jogadores,
      agora: this.agora,
      aleatorio: this.aleatorio,
    });
    return this;
  }

  sentar(...ids: number[]): this {
    for (const n of ids) this.agir(`j${n}`, { tipo: 'sentar', lugar: n - 1 });
    return this;
  }

  /** `id` está ○ há `haMs`. */
  sair(id: string, haMs = 0): this {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id: j.id, nome: j.nome, conectado: false, foraDesde: this.agora - haMs } : j));
    return this;
  }

  ver(id: string): VisaoDoTruco {
    return regrasDoTruco.visao(this.estado, id, this.jogadores, this.agora);
  }

  /** Começa com a mão dada por um baralho conhecido: `maos[lugar]` e a `vira`, o mão no lugar 0. */
  comecarCom(maos: Carta[][], vira: Carta): this {
    this.sentar(1, 2, 3, 4).agir('j1', { tipo: 'comecar' });
    const usadas = new Set([...maos.flat(), vira]);
    const resto = BARALHO.filter((c) => !usadas.has(c));
    this.estado = {
      ...this.estado,
      maoInicial: 0,
      mao: {
        ...(this.estado.mao as NonNullable<EstadoDoTruco['mao']>),
        vira,
        maos: maos.map((m) => [...m]),
        monte: resto,
        vez: 0,
        vazas: [{ abriu: 0, jogadas: [], vencedor: null }],
      },
    };
    return this;
  }
}

const MAOS: Carta[][] = [
  ['Kp', '3c', '6e'],
  ['5o', '7o', 'Qe'],
  ['Kc', '4e', '2o'],
  ['2e', 'Ao', 'Jc'],
];

describe('lugares na minha tela', () => {
  it('eu embaixo, à minha direita o próximo, em frente o parceiro, à esquerda o outro (as 4 posições × 4 lugares)', () => {
    const esperado: Record<number, string[]> = {
      0: ['baixo', 'direita', 'cima', 'esquerda'],
      1: ['esquerda', 'baixo', 'direita', 'cima'],
      2: ['cima', 'esquerda', 'baixo', 'direita'],
      3: ['direita', 'cima', 'esquerda', 'baixo'],
    };
    for (const eu of [0, 1, 2, 3]) {
      expect(
        [0, 1, 2, 3].map((lugar) => posicaoNaTela(lugar, eu)),
        `eu no lugar ${eu}`,
      ).toEqual(esperado[eu]);
      for (const posicao of POSICOES) expect(posicaoNaTela(lugarNaPosicao(posicao, eu), eu)).toBe(posicao);
      // O parceiro sempre em frente; os adversários dos lados.
      expect(posicaoNaTela((eu + 2) % 4, eu)).toBe('cima');
      expect([posicaoNaTela((eu + 1) % 4, eu), posicaoNaTela((eu + 3) % 4, eu)].sort()).toEqual(['direita', 'esquerda']);
    }
  });

  it('quem assiste vê a azul embaixo: lugar 0 embaixo, 1 à direita, 2 em cima, 3 à esquerda', () => {
    expect(lugarDeBaixo(null)).toBe(0);
    expect([0, 1, 2, 3].map((lugar) => posicaoNaTela(lugar, null))).toEqual(['baixo', 'direita', 'cima', 'esquerda']);
    expect(lugarNaPosicao('cima', null)).toBe(2);
  });

  it('a lousa põe a minha dupla à esquerda; para quem assiste, a azul', () => {
    expect(duplaDaEsquerda(0)).toBe(0);
    expect(duplaDaEsquerda(2)).toBe(0);
    expect(duplaDaEsquerda(1)).toBe(1);
    expect(duplaDaEsquerda(3)).toBe(1);
    expect(duplaDaEsquerda(null)).toBe(0);
  });

  it('nomes da dupla: inteiros nas frases, curtos na lousa', () => {
    const sala = new Sala();
    sala.jogadores[0] = { id: 'j1', nome: 'Maximiliano Souza', conectado: true };
    sala.sentar(1, 2, 3, 4);
    const v = sala.ver('j1');
    expect(nomesDaDupla(v, sala.jogadores, 0)).toBe('Maximiliano Souza e Bia');
    expect(nomesCurtosDaDupla(v, sala.jogadores, 0)).toBe('Maximil…·Bia');
    expect(nomesCurtosDaDupla(v, sala.jogadores, 1)).toBe('Caio·Duda');
  });
});

describe('as linhas do Começar ([2])', () => {
  it('só você na sala', () => {
    const sala = new Sala(1).sentar(1);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO)).toEqual({ botao: true, ativo: false, linha: 'Só você aqui. Passe o código 4821 para a turma.' });
  });

  it('quem saiu da sala de verdade não conta como companhia', () => {
    const sala = new Sala(2).sentar(1, 2).sair('j2', TOLERANCIA_DE_SAIDA_MS);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO).linha).toBe('Só você aqui. Passe o código 4821 para a turma.');
    // Na tolerância, ainda conta.
    const outra = new Sala(2).sentar(1, 2).sair('j2', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(comecar(outra.ver('j1'), outra.jogadores, CODIGO).linha).toBe('Faltam 2 pessoas na mesa.');
  });

  it('falta gente, com 1, 2 e 3 sentados', () => {
    const sala = new Sala();
    sala.sentar(1);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO).linha).toBe('Faltam 3 pessoas na mesa.');
    sala.sentar(2);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO).linha).toBe('Faltam 2 pessoas na mesa.');
    sala.sentar(3);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO)).toEqual({ botao: true, ativo: false, linha: 'Falta 1 pessoa na mesa.' });
  });

  it('sentado fora há menos de 15 s: "Esperando Duda…"; há 15 s ou mais: fora da sala', () => {
    const sala = new Sala().sentar(1, 2, 3, 4).sair('j4', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO)).toEqual({ botao: true, ativo: false, linha: 'Esperando Duda…' });
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO).linha).toBe('Duda está fora da sala. Espere a pessoa voltar ou tire do lugar.');
  });

  it('quem está fora da sala de verdade vem antes de quem só está na tolerância (dá para tirar do lugar)', () => {
    const sala = new Sala()
      .sentar(1, 2, 3, 4)
      .sair('j2', 1_000)
      .sair('j4', TOLERANCIA_DE_SAIDA_MS + 5);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO).linha).toMatch(/^Duda está fora da sala/);
  });

  it('4 sentados e presentes: Começar ativo, sem linha', () => {
    const sala = new Sala().sentar(1, 2, 3, 4);
    expect(comecar(sala.ver('j1'), sala.jogadores, CODIGO)).toEqual({ botao: true, ativo: true, linha: null });
  });

  it('quem não arruma a mesa não vê o botão: lê quem começa', () => {
    const sala = new Sala().sentar(1, 2, 3, 4);
    for (const id of ['j2', 'j5']) {
      expect(comecar(sala.ver(id), sala.jogadores, CODIGO)).toEqual({
        botao: false,
        ativo: false,
        linha: 'Ana começa a partida quando a mesa estiver pronta.',
      });
    }
  });

  it('a anfitriã fora há 15 s: quem arruma passa a ser o próximo presente', () => {
    const sala = new Sala().sentar(1, 2, 3, 4).sair('j1', TOLERANCIA_DE_SAIDA_MS);
    expect(comecar(sala.ver('j2'), sala.jogadores, CODIGO)).toEqual({
      botao: true,
      ativo: false,
      linha: 'Ana está fora da sala. Espere a pessoa voltar ou tire do lugar.',
    });
    expect(comecar(sala.ver('j3'), sala.jogadores, CODIGO).linha).toBe('Caio começa a partida quando a mesa estiver pronta.');
  });
});

describe('o lugar vago e a fila ([2])', () => {
  it('sem fila: "Sentar aqui" para quem pode tocar; "Lugar vago" para quem está sentado sem arrumar', () => {
    const sala = new Sala().sentar(1, 2, 3);
    expect(lugarVago(sala.ver('j5'), sala.jogadores)).toEqual({ texto: 'Sentar aqui', destaque: false, podeTocar: true });
    expect(lugarVago(sala.ver('j1'), sala.jogadores)).toEqual({ texto: 'Sentar aqui', destaque: false, podeTocar: true });
    expect(lugarVago(sala.ver('j2'), sala.jogadores)).toEqual({ texto: 'Lugar vago', destaque: false, podeTocar: false });
  });

  it('com fila: destaque só para o 1º de próximo presente; os outros veem a vez dele', () => {
    const sala = new Sala().sentar(1, 2, 3).agir('j5', { tipo: 'entrarNaFila' }).agir('j6', { tipo: 'entrarNaFila' });
    expect(lugarVago(sala.ver('j5'), sala.jogadores)).toEqual({ texto: 'Edu, sente aqui', destaque: true, podeTocar: true });
    expect(lugarVago(sala.ver('j6'), sala.jogadores)).toEqual({ texto: 'Vez de Edu sentar', destaque: false, podeTocar: true });
    expect(lugarVago(sala.ver('j2'), sala.jogadores)).toEqual({ texto: 'Vez de Edu sentar', destaque: false, podeTocar: false });
    // Edu sai da sala: ele fica apagado na fila e o destaque passa para a Fabi.
    sala.sair('j5', 2_000);
    expect(lugarVago(sala.ver('j6'), sala.jogadores)).toEqual({ texto: 'Fabi, sente aqui', destaque: true, podeTocar: true });
    expect(filaVisivel(sala.ver('j1'), sala.jogadores)).toEqual([
      { id: 'j5', nome: 'Edu', fora: true },
      { id: 'j6', nome: 'Fabi', fora: false },
    ]);
  });

  it('o botão da fila: entrar, a posição contando só quem está presente, e nada para quem está sentado', () => {
    const sala = new Sala(7);
    sala.jogadores[6] = { id: 'j7', nome: 'Gil', conectado: true };
    sala.sentar(1, 2, 3, 4);
    expect(botaoDaFila(sala.ver('j5'))).toBe('Ficar de próximo');
    expect(botaoDaFila(sala.ver('j1'))).toBeNull();
    sala.agir('j5', { tipo: 'entrarNaFila' }).agir('j6', { tipo: 'entrarNaFila' }).agir('j7', { tipo: 'entrarNaFila' });
    expect(botaoDaFila(sala.ver('j5'))).toBe('Você é o 1º de próximo · Sair da fila');
    expect(botaoDaFila(sala.ver('j7'))).toBe('Você é o 3º de próximo · Sair da fila');
    sala.sair('j5');
    expect(botaoDaFila(sala.ver('j7'))).toBe('Você é o 2º de próximo · Sair da fila');
  });

  it('quem o anfitrião pode mover: sentado (mesmo fora da sala) ou assistindo agora; quem assistia e saiu, não', () => {
    const sala = new Sala().sentar(1, 2, 3);
    const ana = () => sala.ver('j1');
    expect(['j1', 'j2', 'j3', 'j4', 'j5'].map((id) => podeSerMovido(ana(), id))).toEqual([true, true, true, true, true]);
    // Edu (assistindo) e Caio (sentado) saem da sala há 15 s: Caio ainda dá para tirar do lugar; Edu sai da escolha.
    sala.sair('j5', TOLERANCIA_DE_SAIDA_MS).sair('j2', TOLERANCIA_DE_SAIDA_MS);
    expect(podeSerMovido(ana(), 'j5')).toBe(false);
    expect(podeSerMovido(ana(), 'j2')).toBe(true);
    // Na tolerância, Edu ainda conta como assistindo.
    sala.sair('j5', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(podeSerMovido(ana(), 'j5')).toBe(true);
    expect(podeSerMovido(ana(), 'ninguem')).toBe(false);
  });
});

describe('o toque duplo', () => {
  it('a mesma ação de novo, antes de a sala responder, não vai', () => {
    const deveEnviar = criarFiltroDeToqueDuplo();
    const visao = {};
    expect(deveEnviar({ tipo: 'entrarNaFila' }, visao, null)).toBe(true);
    expect(deveEnviar({ tipo: 'entrarNaFila' }, visao, null)).toBe(false);
    // Outra ação vai; e a primeira, depois dela, também (não é mais "de novo").
    expect(deveEnviar({ tipo: 'sentar', lugar: 1 }, visao, null)).toBe(true);
    expect(deveEnviar({ tipo: 'sentar', lugar: 2 }, visao, null)).toBe(true);
    expect(deveEnviar({ tipo: 'entrarNaFila' }, visao, null)).toBe(true);
  });

  it('a mesma ação vale de novo quando a visão muda ou chega um aviso (a recusa da primeira)', () => {
    const deveEnviar = criarFiltroDeToqueDuplo();
    const v1 = {};
    expect(deveEnviar({ tipo: 'sortearDuplas' }, v1, null)).toBe(true);
    // A sala respondeu: visão nova. Sortear de novo vale.
    const v2 = {};
    expect(deveEnviar({ tipo: 'sortearDuplas' }, v2, null)).toBe(true);
    expect(deveEnviar({ tipo: 'sortearDuplas' }, v2, null)).toBe(false);
    // A sala recusou (ou estava sem conexão): o aviso mudou, a mesma ação vale de novo.
    const recusa = { mensagem: 'Sem conexão com a sala. Tente de novo em instantes.', em: 1 };
    expect(deveEnviar({ tipo: 'sortearDuplas' }, v2, recusa)).toBe(true);
    expect(deveEnviar({ tipo: 'sortearDuplas' }, v2, recusa)).toBe(false);
  });

  it('a sala não respondeu: passada a janela, a mesma jogada vale de novo (a carta otimista voltou)', () => {
    const deveEnviar = criarFiltroDeToqueDuplo();
    const visao = {};
    const jogada = { tipo: 'jogar', indice: 0, coberta: false, seq: 7 };
    expect(deveEnviar(jogada, visao, null, 10_000)).toBe(true);
    expect(deveEnviar(jogada, visao, null, 10_000 + JANELA_DO_TOQUE_DUPLO_MS - 1)).toBe(false);
    expect(deveEnviar(jogada, visao, null, 10_000 + JANELA_DO_TOQUE_DUPLO_MS + 6_000)).toBe(true);
    expect(deveEnviar(jogada, visao, null, 10_000 + JANELA_DO_TOQUE_DUPLO_MS + 6_001)).toBe(false);
  });
});

describe('botões possíveis, por fase', () => {
  it('mesa de arrumar: quem arruma move, sorteia (com 4) e começa; os outros sentam ou levantam', () => {
    const sala = new Sala().sentar(1, 2, 3);
    const ana = botoesPossiveis(sala.ver('j1'), sala.jogadores);
    expect(ana).toEqual({
      fase: 'mesa',
      anfitriao: true,
      sentarEm: [3],
      levantar: true,
      mover: true,
      sortear: false,
      fila: null,
      verMaos: true,
      comecar: false,
    });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toEqual({
      fase: 'mesa',
      anfitriao: false,
      sentarEm: [],
      levantar: true,
      mover: false,
      sortear: false,
      fila: null,
      verMaos: false,
      comecar: false,
    });
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores)).toMatchObject({ sentarEm: [3], levantar: false, fila: 'entrar', mover: false });
    sala.sentar(4);
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ sentarEm: [], sortear: true, comecar: true });
    // Um sentado na tolerância segura o Começar (a mesma conta das regras: todos ●).
    sala.sair('j3', 100);
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ sortear: true, comecar: false });
    sala.agir('j6', { tipo: 'entrarNaFila' });
    expect(botoesPossiveis(sala.ver('j6'), sala.jogadores)).toMatchObject({ fila: 'sair' });
  });

  it('partida: só quem está na vez joga e pede; o pedido some quando não muda nada', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toEqual({
      fase: 'partida',
      anfitriao: true,
      jogar: true,
      pedir: 3,
      responder: false,
      aumentar: null,
      decidirOnze: false,
      sentarNoLugar: [],
      fila: null,
    });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toMatchObject({ jogar: false, pedir: null, responder: false });
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores)).toMatchObject({ jogar: false, pedir: null, sentarNoLugar: [], fila: 'entrar' });
    // Ana pede truco: Caio e Duda respondem; Ana não joga até a resposta.
    sala.agir('j1', { tipo: 'pedir', seq: sala.estado.seq });
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ jogar: false, pedir: null, responder: false });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toMatchObject({ responder: true });
    expect(botoesPossiveis(sala.ver('j3'), sala.jogadores)).toMatchObject({ responder: false });
    // Caio aceita: só a dupla dele pode subir depois, e a vez volta para Ana, que já não pede.
    sala.agir('j2', { tipo: 'responder', resposta: 'aceito', seq: sala.estado.seq });
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ jogar: true, pedir: null });
    // Com 10 pontos e a mão valendo 3, pedir não muda nada.
    const outra = new Sala().comecarCom(MAOS, 'Jo');
    outra.estado = { ...outra.estado, placar: [9, 0] };
    expect(botoesPossiveis(outra.ver('j1'), outra.jogadores)).toMatchObject({ pedir: 3 });
    outra.estado = { ...outra.estado, placar: [10, 0], mao: { ...(outra.estado.mao as NonNullable<EstadoDoTruco['mao']>), valor: 3, podeAumentar: 0 } };
    expect(botoesPossiveis(outra.ver('j1'), outra.jogadores)).toMatchObject({ jogar: true, pedir: null });
  });

  it('partida: a pausa desliga tudo; quem assiste pode sentar no lugar de quem está fora', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ jogar: false, pedir: null });
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores)).toMatchObject({ sentarNoLugar: [3] });
  });

  it('partida: a mão de onze, só a dupla com 11 decide', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    sala.estado = { ...sala.estado, placar: [11, 4], mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'onze', decisaoOnze: 0 } };
    expect(botoesPossiveis(sala.ver('j3'), sala.jogadores)).toMatchObject({ decidirOnze: true, jogar: false, pedir: null });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toMatchObject({ decidirOnze: false, jogar: false });
  });

  it('fim: revanche e mudar a mesa só para quem arruma', () => {
    const sala = new Sala().sentar(1, 2, 3, 4);
    sala.estado = { ...sala.estado, fase: 'fim' };
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toEqual({
      fase: 'fim',
      anfitriao: true,
      revanche: true,
      mudarMesa: true,
      levantar: true,
      fila: null,
    });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toMatchObject({ revanche: false, mudarMesa: false, levantar: true });
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores)).toMatchObject({ levantar: false, fila: 'entrar' });
  });
});

describe('a mesa: vez, valor, vira e cartas', () => {
  it('a mão dada: a vira diz a manilha, eu tenho 3 cartas, as vazas estão vazias', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const v = sala.ver('j1');
    expect(postoDaManilha(v.mao!.vira)).toBe('K');
    expect(ehManilha('Kp', 'Jo')).toBe(true);
    expect(ehManilha('3c', 'Jo')).toBe(false);
    expect(minhasCartas(v)).toBe(3);
    expect(minhasCartas(sala.ver('j5'))).toBe(0);
    expect(marcadoresDasVazas(v)).toEqual([null, null, null]);
    expect(cartasNaMesa(v)).toEqual([]);
  });

  it('"Sua vez" para quem joga, "Vez de Ana" para os outros e para quem assiste', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(linhaDaVez(sala.ver('j1'))).toEqual({ tipo: 'sua' });
    const caio = sala.ver('j2');
    const linha = linhaDaVez(caio)!;
    expect(linha).toEqual({ tipo: 'vez', lugar: 0 });
    expect(textoDaLinhaDaVez(linha, caio, sala.jogadores)).toBe('Vez de Ana');
    expect(textoDaLinhaDaVez(linhaDaVez(sala.ver('j5'))!, sala.ver('j5'), sala.jogadores)).toBe('Vez de Ana');
    expect(textoDaLinhaDaVez({ tipo: 'sua' }, caio, sala.jogadores)).toBe('Sua vez');
  });

  it('com truco: quem pediu e o parceiro esperam a outra dupla; a dupla desafiada não tem linha (tem o painel)', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').agir('j1', { tipo: 'pedir', seq: 1 });
    const bia = sala.ver('j3');
    expect(textoDaLinhaDaVez(linhaDaVez(bia)!, bia, sala.jogadores)).toBe('Esperando Caio ou Duda…');
    expect(linhaDaVez(sala.ver('j2'))).toBeNull();
    expect(linhaDaVez(sala.ver('j5'))).toEqual({ tipo: 'resposta', lugares: [1, 3] });
  });

  it('a mesa parada e a mão de onze', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').sair('j4', TOLERANCIA_DE_SAIDA_MS);
    const ana = sala.ver('j1');
    expect(textoDaLinhaDaVez(linhaDaVez(ana)!, ana, sala.jogadores)).toBe('Esperando Duda…');
    const onze = new Sala().comecarCom(MAOS, 'Jo');
    onze.estado = { ...onze.estado, mao: { ...(onze.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'onze', decisaoOnze: 1 } };
    const bia = onze.ver('j3');
    expect(textoDaLinhaDaVez(linhaDaVez(bia)!, bia, onze.jogadores)).toBe('Caio e Duda estão decidindo…');
    expect(linhaDaVez(onze.ver('j2'))).toBeNull();
  });

  it('o chip do valor: "Vale 1" sem cor; depois do truco aceito, na cor de quem pediu', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Vale 1', dupla: null });
    sala.agir('j1', { tipo: 'pedir', seq: sala.estado.seq });
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Vale 1', dupla: null });
    sala.agir('j4', { tipo: 'responder', resposta: 'aumentar', seq: sala.estado.seq });
    // Duda pediu seis: a mão já vale 3 (o truco da Ana foi aceito), na cor da Ana, que pediu.
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Vale 3', dupla: 0 });
    sala.agir('j3', { tipo: 'responder', resposta: 'aceito', seq: sala.estado.seq });
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Vale 6', dupla: 1 });
    expect(chipDoValor(new Sala().sentar(1, 2, 3, 4).ver('j1'))).toBeNull();
  });

  it('o chip na mão de onze e na de ferro', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    sala.estado = { ...sala.estado, mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'onze', decisaoOnze: 0 } };
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Mão de onze · vale 3', dupla: null });
    sala.estado = { ...sala.estado, mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'ferro', decisaoOnze: null } };
    expect(chipDoValor(sala.ver('j2'))).toEqual({ texto: 'Mão de ferro', dupla: null });
    // Na de ferro, as minhas cartas vêm só como posições.
    expect(minhasCartas(sala.ver('j2'))).toBe(3);
  });

  it('as cartas na mesa pousam em frente a quem jogou, na minha tela; a coberta sem face para quem não vê', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    sala.agir('j1', { tipo: 'jogar', indice: 1, coberta: false, seq: sala.estado.seq });
    sala.agir('j2', { tipo: 'jogar', indice: 0, coberta: false, seq: sala.estado.seq });
    expect(cartasNaMesa(sala.ver('j1'))).toEqual([
      { lugar: 0, posicao: 'baixo', carta: '3c', coberta: false, dupla: 0 },
      { lugar: 1, posicao: 'direita', carta: '5o', coberta: false, dupla: 1 },
    ]);
    expect(cartasNaMesa(sala.ver('j2')).map((c) => c.posicao)).toEqual(['esquerda', 'baixo']);
    sala.agir('j3', { tipo: 'jogar', indice: 0, coberta: false, seq: sala.estado.seq });
    sala.agir('j4', { tipo: 'jogar', indice: 0, coberta: false, seq: sala.estado.seq });
    // A 1ª vaza fechou (o K de copas é manilha com vira J): a mesa mostra a vaza nova, vazia.
    expect(marcadoresDasVazas(sala.ver('j1'))).toEqual([0, null, null]);
    expect(cartasNaMesa(sala.ver('j1'))).toEqual([]);
    sala.agir('j3', { tipo: 'jogar', indice: 1, coberta: true, seq: sala.estado.seq });
    expect(cartasNaMesa(sala.ver('j2'))).toEqual([{ lugar: 2, posicao: 'direita', carta: null, coberta: true, dupla: 0 }]);
    expect(cartasNaMesa(sala.ver('j3'))[0]!.carta).toBe('4e');
  });
});

/* ------------------------------------------------------------------ Etapa 6: a mão e as vazas */

/** Joga, na ordem, as cartas das posições dadas, cada uma com o `seq` da mesa naquela hora. */
function jogarEmOrdem(sala: Sala, jogadas: [jogador: number, indice: number, coberta?: boolean][]): Sala {
  for (const [jogador, indice, coberta = false] of jogadas) sala.agir(`j${jogador}`, { tipo: 'jogar', indice, coberta, seq: sala.estado.seq });
  return sala;
}

describe('a mão: minha vez, coberta e o que sobe sem poder ([7])', () => {
  it('na 1ª vaza só a vez joga, e aberta; quem não está na vez lê "Ainda não é sua vez."', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(ehMinhaVez(sala.ver('j1'))).toBe(true);
    expect(possoJogarCoberta(sala.ver('j1'))).toBe(false);
    expect(motivoParaNaoJogar(sala.ver('j1'))).toBeNull();
    expect(ehMinhaVez(sala.ver('j2'))).toBe(false);
    expect(motivoParaNaoJogar(sala.ver('j2'))).toBe('Ainda não é sua vez.');
    // Quem assiste não tem mão.
    expect(ehMinhaVez(sala.ver('j5'))).toBe(false);
    expect(motivoParaNaoJogar(sala.ver('j5'))).toBeNull();
  });

  it('na 2ª e na 3ª vazas a vez pode jogar coberta (fora da mão de ferro)', () => {
    const sala = jogarEmOrdem(new Sala().comecarCom(MAOS, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    // O zap da Ana levou a 1ª: ela abre a 2ª.
    expect(possoJogarCoberta(sala.ver('j1'))).toBe(true);
    expect(possoJogarCoberta(sala.ver('j2'))).toBe(false);
    sala.estado = { ...sala.estado, mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'ferro' } };
    expect(possoJogarCoberta(sala.ver('j1'))).toBe(false);
  });

  it('com truco esperando resposta: "Esperando a resposta do truco."; com a mesa parada, nada (a linha já diz)', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').agir('j1', { tipo: 'pedir', seq: 1 });
    expect(motivoParaNaoJogar(sala.ver('j1'))).toBe('Esperando a resposta do truco.');
    expect(motivoParaNaoJogar(sala.ver('j3'))).toBe('Esperando a resposta do truco.');
    expect(ehMinhaVez(sala.ver('j1'))).toBe(false);
    const parada = new Sala().comecarCom(MAOS, 'Jo').sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(ehMinhaVez(parada.ver('j1'))).toBe(false);
    expect(motivoParaNaoJogar(parada.ver('j1'))).toBeNull();
    expect(motivoParaNaoJogar(parada.ver('j2'))).toBeNull();
  });

  it('a mão fechada não tem motivo; sem mão, também não', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').agir('j1', { tipo: 'pedir', seq: 1 });
    sala.agir('j2', { tipo: 'responder', resposta: 'corro', seq: sala.estado.seq });
    expect(motivoParaNaoJogar(sala.ver('j3'))).toBeNull();
    expect(motivoParaNaoJogar(new Sala().sentar(1, 2, 3, 4).ver('j1'))).toBeNull();
  });

  it('a minha mão, na ordem, com a posição de cada carta; sem a que acabou de sair', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(minhaMao(sala.ver('j1'))).toEqual([
      { indice: 0, carta: 'Kp' },
      { indice: 1, carta: '3c' },
      { indice: 2, carta: '6e' },
    ]);
    const pendente = { indice: 1, carta: '3c' as const, coberta: false, seq: sala.estado.seq };
    expect(minhaMao(sala.ver('j1'), pendente).map((c) => c.indice)).toEqual([0, 2]);
    sala.agir('j1', { tipo: 'jogar', indice: 1, coberta: false, seq: sala.estado.seq });
    expect(minhaMao(sala.ver('j1')).map((c) => c.carta)).toEqual(['Kp', '6e']);
    expect(minhaMao(sala.ver('j5'))).toEqual([]);
    // Na mão de ferro, só as posições, de costas.
    sala.estado = { ...sala.estado, mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'ferro' } };
    expect(minhaMao(sala.ver('j1'))).toEqual([
      { indice: 0, carta: 'virada' },
      { indice: 2, carta: 'virada' },
    ]);
    expect(minhaMao(sala.ver('j1'), { indice: 2, carta: null, coberta: false, seq: 9 })).toEqual([{ indice: 0, carta: 'virada' }]);
    expect(minhaMao(new Sala().sentar(1, 2, 3, 4).ver('j1'))).toEqual([]);
  });

  it('a chave da mão: o número e a vira', () => {
    expect(chaveDaMao(new Sala().comecarCom(MAOS, 'Jo').ver('j1'))).toBe('1|Jo');
    expect(chaveDaMao(new Sala().sentar(1, 2, 3, 4).ver('j1'))).toBeNull();
  });
});

describe('o leque cabe ou vira vaza em miniatura? (pela altura da tela, [6])', () => {
  // Os números das duas telas de referência (truco.css): a borda de baixo da carta da mesa à minha
  // frente (com o anel), o meio da área da mão e a altura do leque aberto, em px do tampo.
  it('em 360 × 780 cabe', () => {
    expect(cabeOLeque({ teto: 346, meioDaMao: 555, alturaDoLeque: 104 * 1.1 * 1.4 })).toBe(true);
  });

  it('em 320 × 600 não cabe: a vaza aparece em miniatura', () => {
    expect(cabeOLeque({ teto: 291, meioDaMao: 412, alturaDoLeque: 84 * 1.1 * 1.4 })).toBe(false);
  });
});

describe('as cartas na mesa: otimista, a que está ganhando e a vaza que fechou ([6], [9])', () => {
  it('a minha carta vai para a mesa na hora, antes da sala confirmar; confirmada, não repete', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const pendente = { indice: 1, carta: '3c' as const, coberta: false, seq: sala.estado.seq };
    expect(vazaNaMesa(sala.ver('j1'), sala.agora, pendente)).toEqual({
      cartas: [{ lugar: 0, posicao: 'baixo', carta: '3c', coberta: false, dupla: 0, ganhando: true, pendente: true }],
      fechada: false,
      vaza: 0,
    });
    sala.agir('j1', { tipo: 'jogar', indice: 1, coberta: false, seq: sala.estado.seq });
    expect(vazaNaMesa(sala.ver('j1'), sala.agora, pendente).cartas).toEqual([
      { lugar: 0, posicao: 'baixo', carta: '3c', coberta: false, dupla: 0, ganhando: true, pendente: false },
    ]);
    // Quem assiste não tem jogada pendente.
    expect(vazaNaMesa(sala.ver('j5'), sala.agora, pendente).cartas).toHaveLength(1);
    expect(vazaNaMesa(new Sala().sentar(1, 2, 3, 4).ver('j1'), 0)).toEqual({ cartas: [], fechada: false, vaza: 0 });
  });

  it('a carta que está ganhando fica por cima; a coberta nunca ganha; dois parceiros no topo, os dois; melada, nenhum', () => {
    expect(lugaresGanhando([{ lugar: 0, carta: '3c', coberta: false }], 'Jo')).toEqual([0]);
    expect(
      lugaresGanhando(
        [
          { lugar: 0, carta: '3c', coberta: false },
          { lugar: 1, carta: '2o', coberta: false },
          { lugar: 2, carta: '3e', coberta: false },
          { lugar: 3, carta: null, coberta: true },
        ],
        'Jo',
      ),
    ).toEqual([0, 2]);
    expect(
      lugaresGanhando(
        [
          { lugar: 0, carta: '3c', coberta: false },
          { lugar: 1, carta: '3o', coberta: false },
        ],
        'Jo',
      ),
    ).toEqual([]);
    expect(
      lugaresGanhando(
        [
          { lugar: 1, carta: '4o', coberta: false },
          { lugar: 2, carta: 'Kp', coberta: true },
        ],
        'Jo',
      ),
    ).toEqual([1]);
    expect(lugaresGanhando([], 'Jo')).toEqual([]);
  });

  it('a vaza que fechou fica 2 s na mesa, com a vencedora em destaque, até alguém jogar na seguinte', () => {
    const sala = jogarEmOrdem(new Sala().comecarCom(MAOS, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    const v = sala.ver('j2');
    const logo = vazaNaMesa(v, sala.agora + 500);
    expect(logo.fechada).toBe(true);
    expect(logo.vaza).toBe(0);
    expect(logo.cartas.map((c) => [c.lugar, c.ganhando])).toEqual([
      [0, true],
      [1, false],
      [2, false],
      [3, false],
    ]);
    expect(vazaRecemFechada(v, sala.agora + VAZA_NA_MESA_MS - 1)?.indice).toBe(0);
    expect(vazaNaMesa(v, sala.agora + VAZA_NA_MESA_MS)).toEqual({ cartas: [], fechada: false, vaza: 1 });
    expect(fimDoAnuncio(v, sala.agora + 500)).toBe(sala.agora + VAZA_NA_MESA_MS);
    expect(fimDoAnuncio(v, sala.agora + VAZA_NA_MESA_MS)).toBeNull();
    // O evento da vaza já saiu da lista (só os últimos ficam): a mesa mostra a vaza nova, sem anúncio.
    expect(vazaRecemFechada({ ...v, eventos: v.eventos.filter((e) => e.tipo !== 'vaza') }, sala.agora + 500)).toBeNull();
    // A minha jogada (otimista) já tira a vaza velha da mesa.
    const ana = sala.ver('j1');
    expect(vazaNaMesa(ana, sala.agora + 500, { indice: 1, carta: '3c', coberta: false, seq: sala.estado.seq }).cartas.map((c) => c.carta)).toEqual(['3c']);
    // Alguém jogou na seguinte: a mesa mostra a vaza nova.
    sala.agir('j1', { tipo: 'jogar', indice: 1, coberta: false, seq: sala.estado.seq });
    expect(vazaNaMesa(sala.ver('j2'), sala.agora + 500)).toMatchObject({ fechada: false, vaza: 1, cartas: [{ lugar: 0, carta: '3c' }] });
  });
});

describe('o anúncio das vazas e do fim da mão ([9], [10] simples)', () => {
  const linhas = (sala: Sala, id = 'j2', depois = 100) => anuncioDaMesa(sala.ver(id), sala.jogadores, sala.agora + depois);

  it('"Ana levou." enquanto a vaza fica na mesa; depois, nada', () => {
    const sala = jogarEmOrdem(new Sala().comecarCom(MAOS, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    expect(linhas(sala)).toEqual(['Ana levou.']);
    expect(linhas(sala, 'j5')).toEqual(['Ana levou.']);
    expect(linhas(sala, 'j2', VAZA_NA_MESA_MS)).toBeNull();
    expect(anuncioDaMesa(new Sala().comecarCom(MAOS, 'Jo').ver('j1'), [], INICIO)).toBeNull();
    expect(anuncioDaMesa(new Sala().sentar(1, 2, 3, 4).ver('j1'), [], INICIO)).toBeNull();
  });

  it('com os nomes curtos das plaquinhas (nomes de 20 letras cabem em 320 px)', () => {
    const sala = jogarEmOrdem(new Sala().comecarCom(MAOS, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    sala.jogadores = sala.jogadores.map((j) => (j.id === 'j1' ? { ...j, nome: 'Maximiliano Gonçalves' } : j));
    expect(linhas(sala)).toEqual(['Maximil… levou.']);
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 0)).toBe('1ª vaza: Maximil… levou.');
    // Em 320 px, com as 6 letras das plaquinhas.
    expect(anuncioDaMesa(sala.ver('j2'), sala.jogadores, sala.agora + 100, 6)).toEqual(['Maxim… levou.']);
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 0, 6)).toBe('1ª vaza: Maxim… levou.');
  });

  it('dois parceiros empatados no topo: "Ana e Bia levaram."', () => {
    const maos: Carta[][] = [
      ['3c', '4c', '5c'],
      ['2o', '4o', '5o'],
      ['3e', '4e', '5e'],
      ['2p', '4p', '5p'],
    ];
    const sala = jogarEmOrdem(new Sala().comecarCom(maos, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    expect(linhas(sala)).toEqual(['Ana e Bia levaram.']);
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 0)).toBe('1ª vaza: Ana e Bia levaram.');
  });

  it('melou a 1ª, melou de novo, e a 3ª decide (baralho fixo)', () => {
    const maos: Carta[][] = [
      ['3c', '2c', '4c'],
      ['3o', '2o', '5o'],
      ['4e', '5e', '6e'],
      ['4p', '6p', '7p'],
    ];
    const sala = jogarEmOrdem(new Sala().comecarCom(maos, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    expect(linhas(sala)).toEqual(['Melou!', 'Quem ganhar a próxima leva a mão.']);
    expect(marcadoresDasVazas(sala.ver('j1'))).toEqual(['empate', null, null]);
    expect(vazaNaMesa(sala.ver('j1'), sala.agora + 100).cartas.every((c) => !c.ganhando)).toBe(true);
    // Depois de melar, abre quem abriu a melada (a Ana).
    jogarEmOrdem(sala, [
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ]);
    expect(linhas(sala)).toEqual(['Melou!', 'Melou de novo! A 3ª decide.']);
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 1)).toBe('2ª vaza: melou.');
    jogarEmOrdem(sala, [
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
    ]);
    // O 7 de paus da Duda leva a 3ª, e a mão; a mesa fica com a vaza até a mão nova.
    expect(linhas(sala, 'j2', 60_000)).toEqual(['Duda levou.', 'Caio e Duda levaram a mão.']);
    expect(vazaNaMesa(sala.ver('j1'), sala.agora + 60_000)).toMatchObject({ fechada: true });
    expect(vazaNaMesa(sala.ver('j1'), sala.agora + 60_000).cartas.filter((c) => c.ganhando).map((c) => c.lugar)).toEqual([3]);
  });

  it('melou nas três: ninguém marca', () => {
    const maos: Carta[][] = [
      ['3c', '2c', '4c'],
      ['3o', '2o', '5o'],
      ['4e', '5e', '7e'],
      ['4p', '6p', '7p'],
    ];
    const sala = new Sala().comecarCom(maos, 'Jo');
    for (let vaza = 0; vaza < 3; vaza++) {
      jogarEmOrdem(sala, [
        [1, vaza],
        [2, vaza],
        [3, vaza],
        [4, vaza],
      ]);
    }
    expect(linhas(sala)).toEqual(['Melou nas três!', 'Ninguém marca.']);
  });

  it('melou a 2ª e a 1ª tinha dono: quem ganhou a 1ª leva a mão', () => {
    const maos: Carta[][] = [
      ['Kp', '3c', '4c'],
      ['5o', '3o', '2o'],
      ['6e', '4e', '5e'],
      ['7p', '4p', '6p'],
    ];
    const sala = jogarEmOrdem(new Sala().comecarCom(maos, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ]);
    expect(linhas(sala)).toEqual(['Melou!', 'Ana e Bia levam a mão: ganharam a 1ª.']);
    // A vaza melada não tem vencedora em destaque.
    expect(vazaNaMesa(sala.ver('j1'), sala.agora).cartas.some((c) => c.ganhando)).toBe(false);
  });

  it('uma vaza para cada lado e a 3ª melou: leva quem ganhou a 1ª', () => {
    const maos: Carta[][] = [
      ['Kp', '4c', '3c'],
      ['5o', 'Kc', '3o'],
      ['6e', '5e', '4e'],
      ['7p', '6p', '4p'],
    ];
    const sala = jogarEmOrdem(new Sala().comecarCom(maos, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ]);
    expect(linhas(sala)).toEqual(['Caio levou.']);
    // O Caio levou a 2ª com o copas: ele abre a 3ª.
    jogarEmOrdem(sala, [
      [2, 2],
      [3, 2],
      [4, 2],
      [1, 2],
    ]);
    expect(linhas(sala)).toEqual(['Melou!', 'Leva quem ganhou a 1ª: Ana e Bia.']);
  });

  it('correram: quem correu e quanto a outra dupla leva', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').agir('j1', { tipo: 'pedir', seq: 1 });
    sala.agir('j4', { tipo: 'responder', resposta: 'corro', seq: sala.estado.seq });
    expect(linhas(sala)).toEqual(['Caio e Duda correram.', 'Ana e Bia +1.']);
  });
});

describe('segurar os marcadores das vazas ([6])', () => {
  it('a vaza já jogada mais perto do dedo; nenhuma jogada, nada', () => {
    const centros = [100, 132, 164];
    expect(vazaMaisPerto(centros, 160, [0, null, null])).toBe(0);
    expect(vazaMaisPerto(centros, 160, [0, 'empate', null])).toBe(1);
    expect(vazaMaisPerto(centros, 90, [0, 'empate', 1])).toBe(0);
    expect(vazaMaisPerto(centros, 200, [0, 'empate', 1])).toBe(2);
    expect(vazaMaisPerto(centros, 130, [null, null, null])).toBeNull();
  });

  it('o título do balão da vaza', () => {
    const sala = jogarEmOrdem(new Sala().comecarCom(MAOS, 'Jo'), [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 0)).toBe('1ª vaza: Ana levou.');
    expect(tituloDaVaza(sala.ver('j2'), sala.jogadores, 2)).toBe('');
    expect(tituloDaVaza(new Sala().sentar(1, 2, 3, 4).ver('j1'), [], 0)).toBe('');
  });
});

describe('truco: o grito da escada, o painel da resposta e a faixa ([8], etapa 7)', () => {
  const pedir = (sala: Sala, quem: string) => sala.agir(quem, { tipo: 'pedir', seq: sala.estado.seq });
  const responder = (sala: Sala, quem: string, resposta: string) => sala.agir(quem, { tipo: 'responder', resposta, seq: sala.estado.seq });
  const botoes = (sala: Sala, id: string) => botoesPossiveis(sala.ver(id), sala.jogadores);

  it('o botão da barra segue a escada: TRUCO!; depois de aceito, só a dupla que aceitou sobe (SEIS!), na vez dela', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(gritoDoBotao(botoes(sala, 'j1'))).toBe('TRUCO!');
    expect(gritoDoBotao(botoes(sala, 'j2'))).toBeNull();
    pedir(sala, 'j1');
    responder(sala, 'j2', 'aceito');
    // A vez voltou para Ana, mas quem sobe agora é a dupla de Caio.
    expect(gritoDoBotao(botoes(sala, 'j1'))).toBeNull();
    sala.agir('j1', { tipo: 'jogar', indice: 1, seq: sala.estado.seq });
    expect(gritoDoBotao(botoes(sala, 'j2'))).toBe('SEIS!');
    expect(gritoDoBotao(botoesPossiveis(new Sala().sentar(1, 2, 3, 4).ver('j1'), []))).toBeNull();
  });

  it('o painel: só a dupla desafiada; ACEITO vale 3, CORRO dá 1 a quem pediu, SEIS! vale 6', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(painelDaResposta(sala.ver('j2'), sala.jogadores)).toBeNull();
    pedir(sala, 'j1');
    const caio = painelDaResposta(sala.ver('j2'), sala.jogadores);
    expect(caio).toEqual({
      aceito: 3,
      corro: { dupla: 0, tentos: 1, nomes: 'Ana·Bia', falado: 'Ana e Bia levam 1' },
      aumentar: { valor: 6, grito: 'SEIS!' },
    });
    expect(painelDaResposta(sala.ver('j4'), sala.jogadores)).toEqual(caio);
    expect(botoes(sala, 'j4')).toMatchObject({ responder: true, aumentar: 6, jogar: false, pedir: null });
    // Quem pediu, o parceiro e quem assiste não respondem.
    for (const id of ['j1', 'j3', 'j5']) {
      expect(painelDaResposta(sala.ver(id), sala.jogadores)).toBeNull();
      expect(botoes(sala, id)).toMatchObject({ responder: false, aumentar: null });
    }
  });

  it('a escada inteira até o DOZE!, alternando as duplas: cada degrau com o valor e o custo de correr', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    pedir(sala, 'j1');
    responder(sala, 'j4', 'aumentar');
    expect(painelDaResposta(sala.ver('j3'), sala.jogadores)).toEqual({
      aceito: 6,
      corro: { dupla: 1, tentos: 3, nomes: 'Caio·Duda', falado: 'Caio e Duda levam 3' },
      aumentar: { valor: 9, grito: 'NOVE!' },
    });
    responder(sala, 'j3', 'aumentar');
    expect(painelDaResposta(sala.ver('j2'), sala.jogadores)).toMatchObject({ aceito: 9, corro: { dupla: 0, tentos: 6 }, aumentar: { valor: 12, grito: 'DOZE!' } });
    responder(sala, 'j2', 'aumentar');
    // No DOZE! não há mais para onde subir: ficam ACEITO e CORRO.
    expect(painelDaResposta(sala.ver('j1'), sala.jogadores)).toMatchObject({ aceito: 12, corro: { dupla: 1, tentos: 9 }, aumentar: null });
    expect(botoes(sala, 'j1')).toMatchObject({ responder: true, aumentar: null });
    responder(sala, 'j1', 'aceito');
    expect(chipDoValor(sala.ver('j5'))).toEqual({ texto: 'Vale 12', dupla: 1 });
    expect(gritoDoBotao(botoes(sala, 'j1'))).toBeNull();
  });

  it('9 respondendo a TRUCO: SEIS! some (9 + 3 ≥ 12); com 8, aparece', () => {
    const com = (placar: [number, number]) => {
      const sala = new Sala().comecarCom(MAOS, 'Jo');
      sala.estado = { ...sala.estado, placar };
      pedir(sala, 'j1');
      return sala;
    };
    const nove = com([0, 9]);
    expect(painelDaResposta(nove.ver('j2'), nove.jogadores)).toMatchObject({ aceito: 3, aumentar: null });
    expect(botoes(nove, 'j2')).toMatchObject({ responder: true, aumentar: null });
    expect(painelDaResposta(com([0, 8]).ver('j2'), com([0, 8]).jogadores)).toMatchObject({ aumentar: { valor: 6, grito: 'SEIS!' } });
    // Quem pede com 9 pode trucar (9 + 1 < 12): o pedido inútil olha o valor de agora.
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    sala.estado = { ...sala.estado, placar: [9, 0] };
    expect(gritoDoBotao(botoes(sala, 'j1'))).toBe('TRUCO!');
  });

  it('sem grito nem painel na mão de onze e na de ferro', () => {
    for (const especial of ['onze', 'ferro'] as const) {
      const sala = new Sala().comecarCom(MAOS, 'Jo');
      const mao = sala.estado.mao as NonNullable<EstadoDoTruco['mao']>;
      sala.estado = { ...sala.estado, placar: especial === 'onze' ? [11, 3] : [11, 11], mao: { ...mao, especial, decisaoOnze: null, valor: especial === 'onze' ? 3 : 1 } };
      expect(botoes(sala, 'j1')).toMatchObject({ jogar: true, pedir: null });
      expect(gritoDoBotao(botoes(sala, 'j1'))).toBeNull();
    }
  });

  it('com a mesa parada (alguém fora há 15 s), o painel some', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    pedir(sala, 'j1');
    sala.sair('j3', TOLERANCIA_DE_SAIDA_MS);
    expect(painelDaResposta(sala.ver('j2'), sala.jogadores)).toBeNull();
    expect(faixaDoPedido(sala.ver('j2'), sala.jogadores)).not.toBeNull();
  });

  it('a faixa do pedido: o grito, quem gritou (nome curto) e quanto vale; some com a resposta', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(faixaDoPedido(sala.ver('j5'), sala.jogadores)).toBeNull();
    expect(faixaDoPedido(new Sala().sentar(1, 2, 3, 4).ver('j1'), sala.jogadores)).toBeNull();
    pedir(sala, 'j1');
    expect(faixaDoPedido(sala.ver('j5'), sala.jogadores)).toEqual({ grito: 'TRUCO!', lugar: 0, nome: 'Ana', dupla: 0, valor: 3 });
    sala.jogadores = sala.jogadores.map((j) => (j.id === 'j4' ? { ...j, nome: 'Maximiliano Souza' } : j));
    responder(sala, 'j4', 'aumentar');
    expect(faixaDoPedido(sala.ver('j1'), sala.jogadores)).toEqual({ grito: 'SEIS!', lugar: 3, nome: 'Maximil…', dupla: 1, valor: 6 });
    expect(faixaDoPedido(sala.ver('j1'), sala.jogadores, 6)!.nome).toBe('Maxim…');
    expect(painelDaResposta(sala.ver('j1'), sala.jogadores, 6)!.corro.nomes).toBe('Caio·Maxim…');
    responder(sala, 'j1', 'corro');
    expect(faixaDoPedido(sala.ver('j1'), sala.jogadores)).toBeNull();
  });
});

/* ------------------------------------------------------------------ Etapa 8: onze, ferro, fim, revanche e menu */

/** A mão dada com o placar pedindo a mão de onze (a dupla com 11 decide) ou a de ferro (11 a 11). */
function comPlacar(sala: Sala, placar: [number, number]): Sala {
  const mao = sala.estado.mao as NonNullable<EstadoDoTruco['mao']>;
  const especial = placar[0] === 11 && placar[1] === 11 ? 'ferro' : placar.includes(11) ? 'onze' : null;
  const decisaoOnze = especial === 'onze' ? (placar[0] === 11 ? 0 : 1) : null;
  sala.estado = { ...sala.estado, placar, mao: { ...mao, especial, decisaoOnze } };
  return sala;
}

describe('mão de onze: o painel, a mão do parceiro e a lousa ([11], etapa 8)', () => {
  const decidir = (sala: Sala, quem: string, jogar: boolean) => sala.agir(quem, { tipo: 'decidirOnze', jogar, seq: sala.estado.seq });

  it('só a dupla com 11 tem o painel: JOGAR vale 3, CORRER dá 1 à outra dupla', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]);
    const ana = painelDaOnze(sala.ver('j1'), sala.jogadores);
    expect(ana).toEqual({ jogar: 3, correr: { dupla: 1, tentos: 1, nomes: 'Caio·Duda', falado: 'Caio e Duda levam 1' } });
    expect(painelDaOnze(sala.ver('j3'), sala.jogadores)).toEqual(ana);
    for (const id of ['j2', 'j4', 'j5']) expect(painelDaOnze(sala.ver(id), sala.jogadores)).toBeNull();
    // A outra dupla com 11: o painel é de Caio e Duda.
    const outra = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [4, 11]);
    expect(painelDaOnze(outra.ver('j4'), outra.jogadores)).toMatchObject({ correr: { dupla: 0, nomes: 'Ana·Bia' } });
    expect(painelDaOnze(outra.ver('j1'), outra.jogadores)).toBeNull();
    // Nomes longos: os curtos da tela (6 letras em 320 px).
    sala.jogadores = sala.jogadores.map((j) => (j.id === 'j2' ? { ...j, nome: 'Maximiliano' } : j));
    expect(painelDaOnze(sala.ver('j1'), sala.jogadores, 6)!.correr.nomes).toBe('Maxim…·Duda');
  });

  it('a dupla que decide vê a mão do parceiro (na ordem da mão); os outros, não', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]);
    expect(maoDoParceiro(sala.ver('j1'))).toEqual({
      lugar: 2,
      cartas: [
        { indice: 0, carta: 'Kc' },
        { indice: 1, carta: '4e' },
        { indice: 2, carta: '2o' },
      ],
    });
    expect(maoDoParceiro(sala.ver('j3'))!.lugar).toBe(0);
    for (const id of ['j2', 'j4', 'j5']) expect(maoDoParceiro(sala.ver(id))).toBeNull();
  });

  it('subir carta antes de decidir: "Primeiro, jogar ou correr." para a dupla; para os outros, a vez', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]);
    expect(motivoParaNaoJogar(sala.ver('j1'))).toBe('Primeiro, jogar ou correr.');
    expect(motivoParaNaoJogar(sala.ver('j3'))).toBe('Primeiro, jogar ou correr.');
    expect(motivoParaNaoJogar(sala.ver('j2'))).toBe('Ainda não é sua vez.');
    expect(ehMinhaVez(sala.ver('j1'))).toBe(false);
  });

  it('a primeira decisão vale pela dupla: jogar some o painel e a mão do parceiro; a mão corre sem truco', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]);
    decidir(sala, 'j3', true);
    for (const id of ['j1', 'j3']) {
      expect(painelDaOnze(sala.ver(id), sala.jogadores)).toBeNull();
      expect(maoDoParceiro(sala.ver(id))).toBeNull();
    }
    expect(chipDoValor(sala.ver('j5'))).toEqual({ texto: 'Mão de onze · vale 3', dupla: null });
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ jogar: true, pedir: null, decidirOnze: false });
    expect(gritoDoBotao(botoesPossiveis(sala.ver('j1'), sala.jogadores))).toBeNull();
    expect(motivoParaNaoJogar(sala.ver('j2'))).toBe('Ainda não é sua vez.');
  });

  it('correr: a mão fecha com 1 para a outra dupla, e o anúncio da mesa diz quem correu', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]);
    decidir(sala, 'j1', false);
    expect(sala.estado.placar).toEqual([11, 9]);
    expect(painelDaOnze(sala.ver('j3'), sala.jogadores)).toBeNull();
    expect(anuncioDaMesa(sala.ver('j5'), sala.jogadores, sala.agora)).toEqual(['Ana e Bia correram.', 'Caio e Duda +1.']);
    // O chip continua dizendo o que a mão valia (o motor deixa o valor em 1 quando a dupla corre).
    expect(sala.estado.mao!.valor).toBe(1);
    expect(chipDoValor(sala.ver('j5'))).toEqual({ texto: 'Mão de onze · vale 3', dupla: null });
  });

  it('com a mesa parada (alguém fora há 15 s), sem painel', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]).sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(painelDaOnze(sala.ver('j1'), sala.jogadores)).toBeNull();
    // A mão do parceiro continua (a visão manda enquanto a dupla decide); só não dá para decidir.
    expect(maoDoParceiro(sala.ver('j1'))).not.toBeNull();
  });

  it('a lousa: o 11 de quem está na onze ganha o círculo de giz; na de ferro, os dois; fora delas, nenhum', () => {
    expect(onzeNaLousa(comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 8]).ver('j2'))).toEqual([0]);
    expect(onzeNaLousa(comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [3, 11]).ver('j5'))).toEqual([1]);
    expect(onzeNaLousa(comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 11]).ver('j1'))).toEqual([0, 1]);
    expect(onzeNaLousa(new Sala().comecarCom(MAOS, 'Jo').ver('j1'))).toEqual([]);
    expect(onzeNaLousa(new Sala().sentar(1, 2, 3, 4).ver('j1'))).toEqual([]);
  });
});

describe('mão de ferro: às cegas, sem truco e sem coberta ([12], etapa 8)', () => {
  it('a minha mão vem só como posições viradas; ninguém tem a mão do parceiro', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 11]);
    expect(ehMaoDeFerro(sala.ver('j1'))).toBe(true);
    expect(ehMaoDeFerro(new Sala().comecarCom(MAOS, 'Jo').ver('j1'))).toBe(false);
    expect(minhaMao(sala.ver('j1'))).toEqual([
      { indice: 0, carta: 'virada' },
      { indice: 1, carta: 'virada' },
      { indice: 2, carta: 'virada' },
    ]);
    expect(maoDoParceiro(sala.ver('j1'))).toBeNull();
    expect(painelDaOnze(sala.ver('j1'), sala.jogadores)).toBeNull();
    expect(chipDoValor(sala.ver('j5'))).toEqual({ texto: 'Mão de ferro', dupla: null });
  });

  it('a carta vira ao pousar na mesa; na 2ª vaza, sem coberta e sem truco', () => {
    const sala = comPlacar(new Sala().comecarCom(MAOS, 'Jo'), [11, 11]);
    jogarEmOrdem(sala, [
      [1, 1],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    // A 1ª vaza: o K de copas (manilha) de Bia levou; Bia abre a 2ª.
    expect(cartasNaMesa(sala.ver('j2'))).toEqual([]);
    expect(marcadoresDasVazas(sala.ver('j2'))).toEqual([0, null, null]);
    expect(ehMinhaVez(sala.ver('j3'))).toBe(true);
    expect(possoJogarCoberta(sala.ver('j3'))).toBe(false);
    expect(botoesPossiveis(sala.ver('j3'), sala.jogadores)).toMatchObject({ jogar: true, pedir: null });
    sala.agir('j3', { tipo: 'jogar', indice: 1, coberta: false, seq: sala.estado.seq });
    expect(cartasNaMesa(sala.ver('j2'))).toEqual([{ lugar: 2, posicao: 'direita', carta: '4e', coberta: false, dupla: 0 }]);
    expect(minhaMao(sala.ver('j3'))).toEqual([{ indice: 2, carta: 'virada' }]);
  });
});

/** O fim da partida com a mesa dos 4 (placar, mãos e trucos à mão: os caminhos até aqui já estão nas regras). */
function noFim(placar: [number, number], pessoas = 6): Sala {
  const sala = new Sala(pessoas).sentar(1, 2, 3, 4);
  sala.estado = { ...sala.estado, fase: 'fim', placar, numeroDaMao: 14, trucosAceitos: 3, mao: null };
  return sala;
}

describe('fim da partida: o resumo e a Revanche ([13], etapa 8)', () => {
  it('quem venceu, o placar final (a vencedora primeiro) e o resumo da partida', () => {
    const sala = noFim([12, 7]);
    const nomes = nomesDasDuplas(sala.ver('j1'), sala.jogadores);
    expect(nomes).toEqual(['Ana e Bia', 'Caio e Duda']);
    expect(resumoDaPartida(sala.ver('j1'), nomes)).toEqual({ vencedora: 0, titulo: 'Ana e Bia venceram!', placar: '12 a 7', resumo: '14 mãos · 3 trucos aceitos' });
    const laranja = noFim([9, 12]);
    expect(resumoDaPartida(laranja.ver('j5'), nomesDasDuplas(laranja.ver('j5'), laranja.jogadores))).toMatchObject({ vencedora: 1, titulo: 'Caio e Duda venceram!', placar: '12 a 9' });
    // Sem fim, nada.
    expect(resumoDaPartida(new Sala().comecarCom(MAOS, 'Jo').ver('j1'), nomes)).toBeNull();
  });

  it('a Revanche de quem arruma: ativa com os 4; os outros leem quem decide', () => {
    const sala = noFim([12, 7]);
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toEqual({ botao: true, ativo: true, linha: null });
    expect(botaoDaRevanche(sala.ver('j2'), sala.jogadores)).toEqual({ botao: false, ativo: false, linha: 'Ana decide a revanche.' });
    expect(botaoDaRevanche(sala.ver('j5'), sala.jogadores)).toEqual({ botao: false, ativo: false, linha: 'Ana decide a revanche.' });
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores)).toMatchObject({ fase: 'fim', revanche: true, mudarMesa: true, levantar: true });
  });

  it('lugar vazio: a fila presente conta; quem está fora da fila não', () => {
    const sala = noFim([12, 7]).agir('j4', { tipo: 'levantar' });
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toEqual({ botao: true, ativo: false, linha: 'Falta 1 pessoa na mesa.' });
    sala.agir('j5', { tipo: 'entrarNaFila' });
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toEqual({ botao: true, ativo: true, linha: null });
    expect(botaoDaFila(sala.ver('j5'))).toBe('Você é o 1º de próximo · Sair da fila');
    // Edu sai da sala: é pulado, e falta gente de novo.
    sala.sair('j5');
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toMatchObject({ ativo: false, linha: 'Falta 1 pessoa na mesa.' });
    // Dois lugares vazios e um só na fila.
    sala.agir('j3', { tipo: 'levantar' }).agir('j6', { tipo: 'entrarNaFila' });
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toMatchObject({ ativo: false, linha: 'Falta 1 pessoa na mesa.' });
  });

  it('sentado fora: "Esperando Duda…" na tolerância; depois, "…ou use Mudar a mesa."', () => {
    const sala = noFim([12, 7]).sair('j4', 100);
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toEqual({ botao: true, ativo: false, linha: 'Esperando Duda…' });
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(botaoDaRevanche(sala.ver('j1'), sala.jogadores)).toEqual({
      botao: true,
      ativo: false,
      linha: 'Duda está fora da sala. Espere a pessoa voltar ou use Mudar a mesa.',
    });
  });

  it('quem deu o lugar continua no título e na lousa (o evento do fim guarda quem jogou), também para quem chega depois', () => {
    const sala = noFim([9, 12]);
    sala.estado = { ...sala.estado, eventos: [{ n: 1, seq: 1, em: 0, tipo: 'fimDaPartida', vencedor: 1, jogaram: ['j1', 'j2', 'j3', 'j4'] }] };
    sala.agir('j4', { tipo: 'levantar' });
    expect(sala.ver('j5').lugares[3]!.id).toBeNull();
    expect(quemJogou(sala.ver('j5'))).toEqual(['j1', 'j2', 'j3', 'j4']);
    expect(nomesDasDuplas(sala.ver('j5'), sala.jogadores)).toEqual(['Ana e Bia', 'Caio e Duda']);
    expect(nomesCurtosDasDuplas(sala.ver('j4'), sala.jogadores)).toEqual(['Ana·Bia', 'Caio·Duda']);
    expect(resumoDaPartida(sala.ver('j5'), nomesDasDuplas(sala.ver('j5'), sala.jogadores))!.titulo).toBe('Caio e Duda venceram!');
    // Sem o evento (uma sala gravada antes dele), quem está sentado; o lugar vazio fica "?".
    sala.estado = { ...sala.estado, eventos: [] };
    expect(nomesDasDuplas(sala.ver('j5'), sala.jogadores)).toEqual(['Ana e Bia', 'Caio e ?']);
    expect(nomesCurtosDasDuplas(sala.ver('j5'), sala.jogadores)).toEqual(['Ana·Bia', 'Caio·?']);
    // Fora do fim, sempre quem está sentado.
    const partida = new Sala().comecarCom(MAOS, 'Jo');
    expect(quemJogou(partida.ver('j1'))).toEqual(['j1', 'j2', 'j3', 'j4']);
  });

  it('a revanche pela fila: Edu entra no lugar de quem deu o lugar, e a mão nova é dada', () => {
    const sala = noFim([12, 7]).agir('j4', { tipo: 'levantar' }).agir('j5', { tipo: 'entrarNaFila' });
    sala.agir('j1', { tipo: 'revanche' });
    const edu = sala.ver('j5');
    expect(edu.fase).toBe('partida');
    expect(edu.meuLugar).toBe(3);
    expect(edu.placar).toEqual([0, 0]);
    expect(edu.fila).toEqual([]);
    expect(edu.mao!.maos).toBeNull();
  });
});

describe('o menu da mesa por papel ([17], etapa 8)', () => {
  it('"Quem assiste vê as mãos" só para quem arruma; "Encerrar partida" só com a partida andando', () => {
    const mesa = new Sala().sentar(1, 2, 3, 4);
    expect(itensDoMenu(mesa.ver('j1'))).toEqual({ verMaos: true, encerrar: false });
    expect(itensDoMenu(mesa.ver('j2'))).toEqual({ verMaos: false, encerrar: false });
    const partida = new Sala().comecarCom(MAOS, 'Jo');
    expect(itensDoMenu(partida.ver('j1'))).toEqual({ verMaos: true, encerrar: true });
    for (const id of ['j2', 'j3', 'j4', 'j5']) expect(itensDoMenu(partida.ver(id))).toEqual({ verMaos: false, encerrar: false });
    expect(itensDoMenu(noFim([12, 7]).ver('j1'))).toEqual({ verMaos: true, encerrar: false });
  });

  it('quem arruma fora há 15 s passa o papel (e os itens) ao próximo presente', () => {
    const partida = new Sala().comecarCom(MAOS, 'Jo').sair('j1', TOLERANCIA_DE_SAIDA_MS);
    expect(itensDoMenu(partida.ver('j2'))).toEqual({ verMaos: true, encerrar: true });
    partida.sair('j1', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(itensDoMenu(partida.ver('j2'))).toEqual({ verMaos: false, encerrar: false });
  });
});

describe('sair da sala ([19], etapa 12)', () => {
  it('sentado no lobby e no fim: pergunta e levanta antes (libera o lugar)', () => {
    const mesa = new Sala().sentar(1, 2, 3);
    expect(comoSairDaSala(mesa.ver('j2'))).toEqual({ pergunta: 'Sair da sala?', antes: { tipo: 'levantar' } });
    expect(comoSairDaSala(noFim([12, 7]).ver('j3'))).toEqual({ pergunta: 'Sair da sala?', antes: { tipo: 'levantar' } });
  });

  it('sentado na partida: pergunta, mas não levanta (as cartas são do lugar; a mesa espera)', () => {
    const partida = new Sala().comecarCom(MAOS, 'Jo');
    expect(comoSairDaSala(partida.ver('j4'))).toEqual({
      pergunta: 'Sair da mesa? O jogo para até você voltar ou alguém sentar no seu lugar.',
      antes: null,
    });
  });

  it('quem assiste sai sem perguntar; de próximo, sai da fila antes', () => {
    const mesa = new Sala().sentar(1, 2, 3).agir('j5', { tipo: 'entrarNaFila' });
    expect(comoSairDaSala(mesa.ver('j5'))).toEqual({ pergunta: null, antes: { tipo: 'sairDaFila' } });
    expect(comoSairDaSala(mesa.ver('j6'))).toEqual({ pergunta: null, antes: null });
    const partida = new Sala().comecarCom(MAOS, 'Jo').agir('j6', { tipo: 'entrarNaFila' });
    expect(comoSairDaSala(partida.ver('j6'))).toEqual({ pergunta: null, antes: { tipo: 'sairDaFila' } });
    expect(comoSairDaSala(partida.ver('j5'))).toEqual({ pergunta: null, antes: null });
  });
});

describe('o reenvio que chega tarde (etapa 12)', () => {
  const MUDOU = { mensagem: 'A mesa mudou.', em: 7_000 };

  it('a jogada que voltou para a mão (6 s sem resposta) e saiu de novo: a 1ª valeu tarde, a recusa da 2ª não aparece', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const seq = sala.estado.seq;
    const memoria = criarMemoriaDoReenvio();
    memoria.enviou({ tipo: 'jogar', indice: 0, coberta: false, seq }, 0);
    memoria.enviou({ tipo: 'jogar', indice: 1, coberta: false, seq }, 6_500);
    // A 1ª chega e vale; a 2ª, com o seq de antes, é recusada pelas regras.
    sala.agir('j1', { tipo: 'jogar', indice: 0, coberta: false, seq });
    expect(() => sala.agir('j1', { tipo: 'jogar', indice: 1, coberta: false, seq })).toThrow(MUDOU.mensagem);
    expect(memoria.ehRecusaDoReenvio(MUDOU, sala.estado.seq)).toBe(true);
    // A recusa que chegou antes do reenvio, ou com a mesa ainda no seq dele, ou outra recusa: aparecem.
    expect(memoria.ehRecusaDoReenvio({ ...MUDOU, em: 6_000 }, sala.estado.seq)).toBe(false);
    expect(memoria.ehRecusaDoReenvio(MUDOU, seq)).toBe(false);
    expect(memoria.ehRecusaDoReenvio({ mensagem: 'Ainda não é sua vez.', em: 7_000 }, sala.estado.seq)).toBe(false);
  });

  it('qualquer ação de mesa de novo no mesmo seq conta (a resposta, o grito); uma ação de seq novo zera', () => {
    const memoria = criarMemoriaDoReenvio();
    memoria.enviou({ tipo: 'responder', resposta: 'aceito', seq: 4 }, 0);
    memoria.enviou({ tipo: 'responder', resposta: 'corro', seq: 4 }, 6_200);
    expect(memoria.ehRecusaDoReenvio(MUDOU, 5)).toBe(true);
    memoria.enviou({ tipo: 'pedir', seq: 5 }, 6_900);
    expect(memoria.ehRecusaDoReenvio(MUDOU, 6)).toBe(false);
    // Ações sem seq (sentar, a fila, o lugar) não mexem na memória.
    memoria.enviou({ tipo: 'pedir', seq: 5 }, 6_950);
    memoria.enviou({ tipo: 'entrarNaFila' }, 6_960);
    expect(memoria.ehRecusaDoReenvio(MUDOU, 6)).toBe(true);
  });

  it('a corrida de dois parceiros (cada um mandou uma vez): a recusa da segunda continua aparecendo', () => {
    const memoria = criarMemoriaDoReenvio();
    expect(memoria.ehRecusaDoReenvio(MUDOU, 9)).toBe(false);
    memoria.enviou({ tipo: 'responder', resposta: 'corro', seq: 8 }, 6_000);
    expect(memoria.ehRecusaDoReenvio(MUDOU, 9)).toBe(false);
  });
});

describe('sem conexão: a mão travada e os botões desligados ([14], etapa 9)', () => {
  it('só "conectado" conta como conexão', () => {
    expect(semConexao('conectado')).toBe(false);
    for (const status of ['conectando', 'reconectando', 'encerrada'] as const) expect(semConexao(status)).toBe(true);
  });

  it('na partida, sem conexão, nada funciona: jogar, gritar, responder, decidir, sentar no lugar nem a fila', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(botoesPossiveis(sala.ver('j1'), sala.jogadores, 'conectado')).toMatchObject({ jogar: true, pedir: 3 });
    for (const status of ['reconectando', 'conectando'] as const) {
      expect(botoesPossiveis(sala.ver('j1'), sala.jogadores, status)).toEqual({
        fase: 'partida',
        anfitriao: true,
        jogar: false,
        pedir: null,
        responder: false,
        aumentar: null,
        decidirOnze: false,
        sentarNoLugar: [],
        fila: null,
      });
    }
    sala.agir('j1', { tipo: 'pedir', seq: sala.estado.seq });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores)).toMatchObject({ responder: true, aumentar: 6 });
    expect(botoesPossiveis(sala.ver('j2'), sala.jogadores, 'reconectando')).toMatchObject({ responder: false, aumentar: null });
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores)).toMatchObject({ sentarNoLugar: [3], fila: 'entrar' });
    expect(botoesPossiveis(sala.ver('j5'), sala.jogadores, 'reconectando')).toMatchObject({ sentarNoLugar: [], fila: null });
  });

  it('na mesa de arrumar e no fim os botões ficam (a ação vira o aviso de "sem conexão" da sala)', () => {
    const mesa = new Sala().sentar(1, 2, 3, 4);
    expect(botoesPossiveis(mesa.ver('j1'), mesa.jogadores, 'reconectando')).toEqual(botoesPossiveis(mesa.ver('j1'), mesa.jogadores));
  });
});

describe('quem assiste: segurar para ver as mãos e sentar no lugar ([14], [15], etapa 9)', () => {
  it('o que segurar mostra: as 4 mãos; nada com a visão desligada ou na mão de ferro; sentado ou sem mão, null', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(oQueQuemAssisteVe(sala.ver('j5'))).toBe('ver');
    expect(oQueQuemAssisteVe(sala.ver('j1'))).toBeNull();
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    expect(oQueQuemAssisteVe(sala.ver('j5'))).toBe('desligada');
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: true });
    sala.estado = { ...sala.estado, mao: { ...(sala.estado.mao as NonNullable<EstadoDoTruco['mao']>), especial: 'ferro' } };
    expect(oQueQuemAssisteVe(sala.ver('j5'))).toBe('ferro');
    sala.estado = { ...sala.estado, mao: null };
    expect(oQueQuemAssisteVe(sala.ver('j5'))).toBeNull();
  });

  it('as mãos à vista: por lugar, só as cartas que ainda estão na mão; sentado nunca recebe', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(maosDeQuemAssiste(sala.ver('j5'))).toEqual(MAOS);
    sala.agir('j1', { tipo: 'jogar', indice: 1, seq: sala.estado.seq });
    expect(maosDeQuemAssiste(sala.ver('j5'))).toEqual([['Kp', '6e'], MAOS[1], MAOS[2], MAOS[3]]);
    for (const id of ['j1', 'j2', 'j3', 'j4']) expect(maosDeQuemAssiste(sala.ver(id))).toBeNull();
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    expect(maosDeQuemAssiste(sala.ver('j5'))).toBeNull();
  });

  it('"Sentar no lugar de Duda": um botão por lugar de quem está fora; destaque só para o 1º de próximo presente', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect(lugaresParaSentar(sala.ver('j5'), sala.jogadores)).toEqual({ lugares: [], destaque: false });
    sala.agir('j6', { tipo: 'entrarNaFila' });
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(lugaresParaSentar(sala.ver('j5'), sala.jogadores).lugares).toEqual([]);
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS).sair('j2', TOLERANCIA_DE_SAIDA_MS);
    expect(lugaresParaSentar(sala.ver('j6'), sala.jogadores)).toEqual({
      lugares: [
        { lugar: 1, nome: 'Caio' },
        { lugar: 3, nome: 'Duda' },
      ],
      destaque: true,
    });
    expect(lugaresParaSentar(sala.ver('j5'), sala.jogadores).destaque).toBe(false);
    // Sentado não senta no lugar de ninguém; fora da partida, nada.
    expect(lugaresParaSentar(sala.ver('j1'), sala.jogadores)).toEqual({ lugares: [], destaque: false });
    expect(lugaresParaSentar({ ...sala.ver('j6'), fase: 'fim' }, sala.jogadores)).toEqual({ lugares: [], destaque: false });
    // Sem nome na lista: "?".
    expect(lugaresParaSentar(sala.ver('j6'), sala.jogadores.filter((j) => j.id !== 'j2')).lugares[0]).toEqual({ lugar: 1, nome: '?' });
  });

  it('a confirmação: o dono e o parceiro do lugar, sem "dela"/"dele"', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(confirmacaoDeSentar(sala.ver('j5'), sala.jogadores, 3)).toBe(
      'Sentar no lugar de Duda? Você fica com as cartas de Duda e joga com Caio. Se Duda voltar, pode pedir o lugar.',
    );
    const longos = sala.jogadores.map((j) => ({ ...j, nome: `${j.nome}lindo Pereira` }));
    expect(confirmacaoDeSentar(sala.ver('j5'), longos, 1, 6)).toMatch(/^Sentar no lugar de Caiol…\? .* joga com Dudal…\./);
    expect(confirmacaoDeSentar(sala.ver('j5'), [], 0)).toMatch(/^Sentar no lugar de \?\?/);
  });

  it('pedir o lugar pela plaquinha: quem assiste, na partida, de quem está sentado e na sala', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    expect([0, 1, 2, 3].map((l) => podePedirOLugar(sala.ver('j5'), l))).toEqual([true, true, true, true]);
    expect(podePedirOLugar(sala.ver('j1'), 2)).toBe(false);
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    expect(podePedirOLugar(sala.ver('j5'), 3)).toBe(false);
    expect(podePedirOLugar(sala.ver('j5'), 7)).toBe(false);
    expect(podePedirOLugar({ ...sala.ver('j5'), fase: 'fim' }, 0)).toBe(false);
    const mesa = new Sala().sentar(1, 2);
    expect(podePedirOLugar(mesa.ver('j5'), 0)).toBe(false);
  });
});

describe('o nome curto sem confusão ([14]: "Duda" e "Duda B")', () => {
  it('a 1ª palavra; com outra pessoa do mesmo nome curto, a inicial da 2ª junto', () => {
    const jogadores = [
      { id: 'a', nome: 'Duda', conectado: false },
      { id: 'b', nome: 'Duda B', conectado: true },
      { id: 'c', nome: 'Maria Eduarda', conectado: true },
      { id: 'd', nome: 'Maria Clara', conectado: true },
      { id: 'e', nome: 'Maximiliano Souza', conectado: true },
    ];
    expect(nomeCurtoDe('a', jogadores)).toBe('Duda');
    expect(nomeCurtoDe('b', jogadores)).toBe('Duda B');
    expect(nomeCurtoDe('c', jogadores)).toBe('Maria E.');
    expect(nomeCurtoDe('d', jogadores)).toBe('Maria C.');
    expect(nomeCurtoDe('e', jogadores, 6)).toBe('Maxim…');
    expect(nomeCurtoDe('x', jogadores)).toBe('?');
    expect(nomeCurtoDe(null, jogadores)).toBe('?');
  });
});
