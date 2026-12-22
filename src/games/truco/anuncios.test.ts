import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, type Jogador } from '../../core/sala/contrato';
import {
  ATRASO_COMUM_MS,
  ATRASO_COM_SOM_MS,
  ATRASO_MAXIMO_MS,
  AVISO_CURTO_MS,
  AVISO_MS,
  FIM_DEPOIS_DA_VAZA_MS,
  anuncioDaVolta,
  anunciosNovos,
  avisoDeAnfitriao,
  avisoDeQuemAssiste,
  avisoDoEvento,
  chegaramParaAssistir,
  espalharAvisos,
  faixaDaPausa,
  lerVolta,
  meuPedidoDeLugar,
  momentoDoEfeito,
  pedidoParaMim,
  quemEstaNoMeuLugar,
  ultimoEvento,
  type Anuncio,
  type Volta,
} from './anuncios';
import { mulberry32 } from './motor/baralho';
import { estadoInicial, regrasDoTruco } from './regras';
import { ESPERA_PARA_PEDIR_DE_NOVO_MS, TOLERANCIA_DE_SAIDA_MS, type EstadoDoTruco, type EventoVisivel, type VisaoDoTruco } from './tipos';

/**
 * Os anúncios dos gritos e o "Caio é o mão" (plano da Fase 5, etapa 7), sobre visões de verdade:
 * j1 Ana (lugar 0) e j3 Bia (2), dupla azul; j2 Caio (1) e j4 Duda (3), dupla laranja; j5 Edu
 * assiste. O relógio da sala anda à mão.
 */
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu'];
const INICIO = 1_000_000;

class Sala {
  estado: EstadoDoTruco = estadoInicial();
  agora = INICIO;
  jogadores: Jogador[] = NOMES.map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  aleatorio = mulberry32(5);

  agir(autor: string, acao: unknown): this {
    this.estado = regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), {
      autor,
      jogadores: this.jogadores,
      agora: this.agora,
      aleatorio: this.aleatorio,
    });
    return this;
  }

  comecar(): this {
    for (let i = 0; i < 4; i++) this.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
    return this.agir('j1', { tipo: 'comecar' });
  }

  /** Quem está na vez agora. */
  vez(): string {
    return this.estado.lugares[this.estado.mao!.vez]!;
  }

  /** O lugar da dupla desafiada pelo pedido aberto (o próximo depois de quem pediu). */
  desafiado(): string {
    return this.estado.lugares[(this.estado.mao!.pedido!.quem + 1) % 4]!;
  }

  pedir(): this {
    return this.agir(this.vez(), { tipo: 'pedir', seq: this.estado.seq });
  }

  responder(resposta: string, quem = this.desafiado()): this {
    return this.agir(quem, { tipo: 'responder', resposta, seq: this.estado.seq });
  }

  ver(id = 'j5'): VisaoDoTruco {
    return regrasDoTruco.visao(this.estado, id, this.jogadores, this.agora);
  }

  nome(lugar: number): string {
    return NOMES[Number(this.estado.lugares[lugar]!.slice(1)) - 1]!;
  }
}

/** Só os anúncios (sem `n` e `em`) dos eventos depois de `depoisDe`. */
function anuncios(sala: Sala, depoisDe = 0, id = 'j5', letras?: number): Anuncio[] {
  return anunciosNovos(sala.ver(id), sala.jogadores, depoisDe, letras).map((a) => a.anuncio);
}

describe('"Caio é o mão" na 1ª mão da partida ([5])', () => {
  it('o carimbo pequeno com o nome curto de quem abre, no evento da mão dada', () => {
    const sala = new Sala().comecar();
    const mao = sala.estado.maoInicial;
    const [novo] = anunciosNovos(sala.ver(), sala.jogadores, 0);
    expect(novo).toEqual({ n: 1, em: INICIO, anuncio: { tipo: 'aviso', texto: `${sala.nome(mao)} é o mão`, falado: `${sala.nome(mao)} é o mão.` } });
    // Igual para quem joga.
    expect(anuncios(sala, 0, 'j1')).toEqual([novo!.anuncio]);
  });

  it('nas mãos seguintes, nada (o mão só gira)', () => {
    const sala = new Sala().comecar();
    const antes = ultimoEvento(sala.ver());
    sala.pedir().responder('corro');
    sala.agora += 3_000;
    sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
    expect(sala.estado.numeroDaMao).toBe(2);
    expect(anuncios(sala, antes).filter((a) => a.tipo === 'aviso')).toEqual([]);
  });

  it('nome longo: curto, com as letras da tela; sem nome na lista da sala: "?"', () => {
    const sala = new Sala();
    sala.jogadores = sala.jogadores.map((j) => ({ ...j, nome: `${j.nome}rabelinha Souza` }));
    sala.comecar();
    expect(anuncios(sala, 0, 'j5', 6)).toEqual([expect.objectContaining({ texto: expect.stringMatching(/^\S{5}… é o mão$/) })]);
    expect(anunciosNovos(sala.ver(), [], 0)).toEqual([expect.objectContaining({ anuncio: { tipo: 'aviso', texto: '? é o mão', falado: '? é o mão.' } })]);
  });
});

describe('os gritos e as respostas ([8])', () => {
  it('TRUCO!: o grito, quem pediu (curto na faixa, inteiro para o leitor de tela) e a dupla', () => {
    const sala = new Sala().comecar();
    const depois = ultimoEvento(sala.ver());
    const lugar = sala.estado.mao!.vez;
    sala.agora += 500;
    sala.pedir();
    const [novo] = anunciosNovos(sala.ver(), sala.jogadores, depois);
    expect(novo).toEqual({
      n: depois + 1,
      em: INICIO + 500,
      anuncio: { tipo: 'pedido', grito: 'TRUCO!', lugar, dupla: lugar % 2, faixa: `${sala.nome(lugar)} pediu`, falado: `${sala.nome(lugar)} pediu truco.` },
    });
  });

  it('a escada até o DOZE!: SEIS!, NOVE! e DOZE! saem como pedidos de quem subiu', () => {
    const sala = new Sala().comecar();
    const depois = ultimoEvento(sala.ver());
    sala.pedir().responder('aumentar');
    const subiu1 = sala.estado.mao!.pedido!.quem;
    sala.responder('aumentar');
    sala.responder('aumentar');
    const lista = anuncios(sala, depois);
    expect(lista.map((a) => a.tipo === 'pedido' && a.grito)).toEqual(['TRUCO!', 'SEIS!', 'NOVE!', 'DOZE!']);
    expect(lista[1]).toMatchObject({ lugar: subiu1, faixa: `${sala.nome(subiu1)} pediu`, falado: `${sala.nome(subiu1)} pediu seis.` });
    expect(lista[3]).toMatchObject({ falado: expect.stringMatching(/pediu doze\.$/) });
  });

  it('ACEITO!: "Vale 3" (o valor do pedido), com quem aceitou', () => {
    const sala = new Sala().comecar();
    sala.pedir();
    const depois = ultimoEvento(sala.ver());
    const quem = sala.desafiado();
    const lugar = sala.estado.lugares.indexOf(quem);
    sala.responder('aceito', quem);
    expect(anuncios(sala, depois)).toEqual([
      { tipo: 'resposta', grito: 'ACEITO!', lugar, dupla: lugar % 2, faixa: `${sala.nome(lugar)} aceitou`, linha: 'Vale 3', falado: `${sala.nome(lugar)} aceitou. Vale 3.` },
    ]);
  });

  it('ACEITO! depois do SEIS!: "Vale 6"', () => {
    const sala = new Sala().comecar();
    sala.pedir().responder('aumentar').responder('aceito');
    expect(anuncios(sala).at(-1)).toMatchObject({ grito: 'ACEITO!', linha: 'Vale 6' });
  });

  it('CORREU: quem correu, e a outra dupla leva o degrau de baixo (os nomes curtos na linha)', () => {
    const sala = new Sala().comecar();
    sala.pedir().responder('aumentar');
    const pediuSeis = sala.estado.mao!.pedido!.dupla;
    const quem = sala.desafiado();
    const lugar = sala.estado.lugares.indexOf(quem);
    sala.responder('corro', quem);
    const dupla = [pediuSeis, pediuSeis + 2].map((l) => sala.nome(l)).join(' e ');
    expect(anuncios(sala).at(-1)).toEqual({
      tipo: 'resposta',
      grito: 'CORREU',
      lugar,
      dupla: lugar % 2,
      faixa: `${sala.nome(lugar)} correu`,
      linha: `${dupla} levam 3`,
      falado: `${sala.nome(lugar)} correu. ${dupla} levam 3.`,
    });
  });

  it('só os eventos depois de `depoisDe`; jogar carta não tem carimbo (ainda)', () => {
    const sala = new Sala().comecar();
    const depois = ultimoEvento(sala.ver());
    sala.agir(sala.vez(), { tipo: 'jogar', indice: 0, seq: sala.estado.seq });
    expect(anuncios(sala, depois)).toEqual([]);
    expect(ultimoEvento(sala.ver())).toBe(depois + 1);
    expect(ultimoEvento(regrasDoTruco.visao(estadoInicial(), 'j1', [], INICIO))).toBe(0);
  });
});

describe('respostas que já não dá para contar direito', () => {
  /** Uma visão de mentira: só os eventos e a mão (o resto não importa aqui). */
  function visaoCom(eventos: EventoVisivel[], mao: Partial<NonNullable<VisaoDoTruco['mao']>> | null): VisaoDoTruco {
    const sala = new Sala().comecar();
    const visao = sala.ver();
    return { ...visao, eventos, mao: mao === null ? null : { ...visao.mao!, ...mao } };
  }
  const jogadores = NOMES.map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));

  it('ACEITO! sem o pedido nos últimos eventos: vale o que a mão vale agora; sem a mão, nada', () => {
    const aceito: EventoVisivel = { n: 40, seq: 9, em: INICIO, tipo: 'respondeu', lugar: 1, resposta: 'aceito' };
    expect(anunciosNovos(visaoCom([aceito], { valor: 6 }), jogadores, 0)[0]!.anuncio).toMatchObject({ grito: 'ACEITO!', linha: 'Vale 6' });
    expect(anunciosNovos(visaoCom([aceito], null), jogadores, 0)).toEqual([]);
  });

  it('CORREU sem o fim da mão (ou com fim sem vencedor): nada', () => {
    const corro: EventoVisivel = { n: 40, seq: 9, em: INICIO, tipo: 'respondeu', lugar: 1, resposta: 'corro' };
    expect(anunciosNovos(visaoCom([corro], {}), jogadores, 0)).toEqual([]);
    const semVencedor: EventoVisivel = { n: 41, seq: 9, em: INICIO, tipo: 'fimDaMao', vencedor: null, tentos: 0 };
    expect(anunciosNovos(visaoCom([corro, semVencedor], {}), jogadores, 0)).toEqual([]);
  });

  it('a mão dada sem a mão na visão (a partida já acabou): nada', () => {
    const deu: EventoVisivel = { n: 1, seq: 1, em: INICIO, tipo: 'deu' };
    expect(anunciosNovos(visaoCom([deu], null), jogadores, 0)).toEqual([]);
  });
});

describe('quando: o ponto comum no relógio da sala (5.1)', () => {
  const EM = 50_000;

  it(`antes do ponto (em + ${ATRASO_COMUM_MS} ms): espera o que falta`, () => {
    expect(momentoDoEfeito(EM, EM)).toEqual({ tipo: 'esperar', ms: ATRASO_COMUM_MS });
    expect(momentoDoEfeito(EM, EM + 100)).toEqual({ tipo: 'esperar', ms: ATRASO_COMUM_MS - 100 });
  });

  it('no ponto e até 600 ms depois: já, com som; depois, só a imagem; mais de 3 s, nada', () => {
    const ponto = EM + ATRASO_COMUM_MS;
    expect(momentoDoEfeito(EM, ponto)).toEqual({ tipo: 'agora', som: true });
    expect(momentoDoEfeito(EM, ponto + ATRASO_COM_SOM_MS)).toEqual({ tipo: 'agora', som: true });
    expect(momentoDoEfeito(EM, ponto + ATRASO_COM_SOM_MS + 1)).toEqual({ tipo: 'agora', som: false });
    expect(momentoDoEfeito(EM, ponto + ATRASO_MAXIMO_MS)).toEqual({ tipo: 'agora', som: false });
    expect(momentoDoEfeito(EM, ponto + ATRASO_MAXIMO_MS + 1)).toEqual({ tipo: 'pular' });
  });
});

/* ------------------------------------------------------------------ Etapa 8: onze, ferro, fim da mão e revanche */

/** A mão atual fecha com o placar dado e, 3 s depois, a sala dá a próxima (a de onze ou a de ferro). */
function proximaMaoCom(sala: Sala, placar: [number, number]): Sala {
  const mao = sala.estado.mao!;
  sala.estado = { ...sala.estado, placar, mao: { ...mao, fim: { vencedor: 0, tentos: 1, motivo: 'vazas' }, fechouEm: sala.agora } };
  sala.agora += 3_000;
  return sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
}

describe('mão de onze e mão de ferro ([11], [12])', () => {
  it('MÃO DE ONZE: "Ana e Bia decidem" para a mesa; "Vocês decidem" no celular de quem decide', () => {
    const sala = proximaMaoCom(new Sala().comecar(), [11, 8]);
    const depois = ultimoEvento(sala.ver()) - 2;
    expect(anuncios(sala, depois)).toEqual([
      { tipo: 'especial', grito: 'MÃO DE ONZE', dupla: 0, faixa: 'Ana e Bia decidem', falado: 'Mão de onze. Ana e Bia decidem: jogar valendo 3 ou correr.' },
    ]);
    expect(anuncios(sala, depois, 'j2')).toEqual(anuncios(sala, depois));
    for (const id of ['j1', 'j3']) {
      expect(anuncios(sala, depois, id)).toEqual([
        { tipo: 'especial', grito: 'MÃO DE ONZE', dupla: 0, faixa: 'Vocês decidem', falado: 'Mão de onze. Vocês decidem: jogar valendo 3 ou correr.' },
      ]);
    }
    // Os nomes curtos na faixa (6 letras em 320 px).
    sala.jogadores = sala.jogadores.map((j) => (j.id === 'j1' ? { ...j, nome: 'Maximiliano' } : j));
    expect(anuncios(sala, depois, 'j5', 6)[0]).toMatchObject({ faixa: 'Maxim… e Bia decidem' });
  });

  it('MÃO DE FERRO: "Quem levar, leva o jogo", sem cor de dupla', () => {
    const sala = proximaMaoCom(new Sala().comecar(), [11, 11]);
    expect(anuncios(sala, ultimoEvento(sala.ver()) - 2, 'j1')).toEqual([
      { tipo: 'especial', grito: 'MÃO DE FERRO', dupla: null, faixa: 'Quem levar, leva o jogo', falado: 'Mão de ferro. Ninguém vê as cartas. Quem levar, leva o jogo.' },
    ]);
  });

  it('jogar a onze: o parceiro lê quem escolheu; a mesa, que a dupla joga valendo 3', () => {
    const sala = proximaMaoCom(new Sala().comecar(), [11, 8]);
    const depois = ultimoEvento(sala.ver());
    sala.agir('j1', { tipo: 'decidirOnze', jogar: true, seq: sala.estado.seq });
    const falado = 'Ana escolheu jogar. Ana e Bia jogam · vale 3.';
    expect(anuncios(sala, depois, 'j3')).toEqual([{ tipo: 'aviso', texto: 'Ana escolheu jogar.', falado, dupla: 0, ms: AVISO_MS }]);
    for (const id of ['j1', 'j2', 'j5']) expect(anuncios(sala, depois, id)).toEqual([{ tipo: 'aviso', texto: 'Ana e Bia jogam · vale 3', falado, dupla: 0, ms: AVISO_MS }]);
  });

  it('correr da onze: CORRERAM, com quem decidiu e o 1 da outra dupla; o fim da mão não ganha outro carimbo', () => {
    const sala = proximaMaoCom(new Sala().comecar(), [8, 11]);
    const depois = ultimoEvento(sala.ver());
    sala.agir('j4', { tipo: 'decidirOnze', jogar: false, seq: sala.estado.seq });
    expect(anuncios(sala, depois)).toEqual([
      {
        tipo: 'resposta',
        grito: 'CORRERAM',
        lugar: 3,
        dupla: 1,
        faixa: 'Duda correu',
        linha: 'Ana e Bia levam 1',
        falado: 'Duda correu. Ana e Bia levam 1.',
      },
    ]);
  });
});

describe('o carimbo do fim da mão ([10])', () => {
  /** A visão da sala com estes eventos (e o placar dado). */
  function comEventos(eventos: EventoVisivel[], placar: [number, number] = [3, 4]): VisaoDoTruco {
    const sala = new Sala().comecar();
    return { ...sala.ver(), placar, eventos };
  }
  const jogadores = NOMES.map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  const EM = INICIO + 9_000;
  const jogou: EventoVisivel = { n: 20, seq: 30, em: EM, tipo: 'jogou', lugar: 3, carta: '4p', coberta: false };
  const vaza = (vencedor: 0 | 1 | 'empate'): EventoVisivel => ({ n: 21, seq: 30, em: EM, tipo: 'vaza', vencedor });

  it('"Ana e Bia levaram!" com o +3 na cor da dupla, depois do destaque da vaza', () => {
    const fim: EventoVisivel = { n: 22, seq: 30, em: EM, tipo: 'fimDaMao', vencedor: 0, tentos: 3 };
    expect(anunciosNovos(comEventos([jogou, vaza(0), fim]), jogadores, 0)).toEqual([
      { n: 22, em: EM + FIM_DEPOIS_DA_VAZA_MS, anuncio: { tipo: 'fim', texto: 'Ana e Bia levaram!', dupla: 0, tentos: 3, falado: 'Ana e Bia levaram a mão: 3 tentos.' } },
    ]);
    const um: EventoVisivel = { n: 22, seq: 30, em: EM, tipo: 'fimDaMao', vencedor: 1, tentos: 1 };
    expect(anunciosNovos(comEventos([jogou, vaza(1), um]), jogadores, 0, 6)[0]!.anuncio).toEqual({
      tipo: 'fim',
      texto: 'Caio e Duda levaram!',
      dupla: 1,
      tentos: 1,
      falado: 'Caio e Duda levaram a mão: 1 tento.',
    });
  });

  it('melou nas três: "Ninguém marca."; com 11 a 11 (a de ferro), "Melou tudo! Dando de novo."', () => {
    const fim: EventoVisivel = { n: 22, seq: 30, em: EM, tipo: 'fimDaMao', vencedor: null, tentos: 0 };
    const [comum] = anunciosNovos(comEventos([jogou, vaza('empate'), fim]), jogadores, 0);
    expect(comum!.anuncio).toEqual({ tipo: 'fim', texto: 'Ninguém marca.', dupla: null, tentos: null, falado: 'Ninguém marca.' });
    const [ferro] = anunciosNovos(comEventos([jogou, vaza('empate'), fim], [11, 11]), jogadores, 0);
    expect(ferro!.anuncio).toMatchObject({ tipo: 'fim', texto: 'Melou tudo! Dando de novo.', dupla: null, tentos: null });
  });

  it('quem correu do truco: só o CORREU (com quem leva), sem o carimbo do fim', () => {
    const sala = new Sala().comecar();
    sala.pedir();
    const depois = ultimoEvento(sala.ver());
    sala.responder('corro');
    expect(anuncios(sala, depois).map((a) => a.tipo)).toEqual(['resposta']);
  });
});

describe('a revanche pela fila ([13])', () => {
  it('"Edu entrou no lugar de Duda", e o "Caio é o mão" logo depois (um carimbo pequeno de cada vez)', () => {
    const sala = new Sala().comecar();
    // A partida acaba: Duda dá o lugar, Edu fica de próximo, Ana pede a revanche.
    sala.estado = { ...sala.estado, fase: 'fim', placar: [12, 4], mao: null };
    sala.agir('j4', { tipo: 'levantar' }).agir('j5', { tipo: 'entrarNaFila' });
    const depois = ultimoEvento(sala.ver());
    sala.agora += 1_000;
    sala.agir('j1', { tipo: 'revanche' });
    const novos = anunciosNovos(sala.ver('j2'), sala.jogadores, depois);
    const mao = sala.estado.maoInicial;
    expect(novos).toEqual([
      {
        n: depois + 1,
        em: sala.agora,
        anuncio: { tipo: 'aviso', texto: 'Edu entrou no lugar de Duda', falado: 'Edu entrou no lugar de Duda.', dupla: 1, ms: AVISO_MS },
      },
      { n: depois + 2, em: sala.agora + AVISO_MS + 200, anuncio: { tipo: 'aviso', texto: `${sala.nome(mao)} é o mão`, falado: `${sala.nome(mao)} é o mão.` } },
    ]);
    expect(AVISO_CURTO_MS).toBeLessThan(AVISO_MS);
  });

  it('quem sentou num lugar sem dono antes: "Edu sentou"; sem nome na lista: "?"', () => {
    const sala = new Sala().comecar();
    const visao = sala.ver();
    const sentou: EventoVisivel = { n: 50, seq: 9, em: INICIO, tipo: 'sentou', lugar: 2, quem: 'j5', saiu: null };
    expect(anunciosNovos({ ...visao, eventos: [sentou] }, sala.jogadores, 0)[0]!.anuncio).toMatchObject({ texto: 'Edu sentou', dupla: 0 });
    const deFora: EventoVisivel = { n: 51, seq: 9, em: INICIO, tipo: 'sentou', lugar: 1, quem: 'j9', saiu: 'j8' };
    expect(anunciosNovos({ ...visao, eventos: [deFora] }, sala.jogadores, 0)[0]!.anuncio).toMatchObject({ texto: '? entrou no lugar de ?', falado: '? entrou no lugar de ?.' });
  });

  it('quem deu o lugar e voltou pela fila senta nele de novo: "Duda sentou", não "Duda entrou no lugar de Duda"', () => {
    const sala = new Sala().comecar();
    sala.estado = { ...sala.estado, fase: 'fim', placar: [12, 4], mao: null };
    sala.agir('j4', { tipo: 'levantar' }).agir('j4', { tipo: 'entrarNaFila' });
    const depois = ultimoEvento(sala.ver());
    sala.agir('j1', { tipo: 'revanche' });
    expect(sala.estado.lugares[3]).toBe('j4');
    expect(anunciosNovos(sala.ver('j2'), sala.jogadores, depois)[0]!.anuncio).toMatchObject({ texto: 'Duda sentou', falado: 'Duda sentou.', dupla: 1 });
  });
});

/* ------------------------------------------------------------------ Etapa 9: queda, retorno e quem assiste */

/** A mesa da etapa 9: j1..j4 sentados (Ana, Caio, Bia, Duda), Edu (j5) e Fabi (j6) assistindo. */
class Queda extends Sala {
  constructor() {
    super();
    this.jogadores = [...this.jogadores, { id: 'j6', nome: 'Fabi', conectado: true }];
  }

  /** `id` está ○ há `haMs`. */
  sair(id: string, haMs = TOLERANCIA_DE_SAIDA_MS): this {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id: j.id, nome: j.nome, conectado: false, foraDesde: this.agora - haMs } : j));
    return this;
  }

  voltar(id: string): this {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id: j.id, nome: j.nome, conectado: true } : j));
    return this;
  }
}

function volta(jogador: string, como: 'chave' | 'nome', foraMs: number): Volta {
  return { jogador, como, foraMs, em: INICIO + 7 };
}

describe('quem senta no lugar de quem caiu e quem volta ([14], etapa 9)', () => {
  it('"Edu entrou no lugar de Duda", com a ◆ da dupla do lugar', () => {
    const sala = new Queda().comecar().sair('j4');
    const depois = ultimoEvento(sala.ver());
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    expect(anuncios(sala, depois, 'j1')).toEqual([{ tipo: 'aviso', texto: 'Edu entrou no lugar de Duda', falado: 'Edu entrou no lugar de Duda.', dupla: 1, ms: AVISO_MS }]);
  });

  it('Edu devolve o lugar: "Olha quem voltou: Duda!" (não "Duda entrou no lugar de Edu")', () => {
    const sala = new Queda().comecar().sair('j4');
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4').agir('j4', { tipo: 'pedirLugar', lugar: 3 });
    const depois = ultimoEvento(sala.ver());
    sala.agir('j5', { tipo: 'cederLugar' });
    expect(anuncios(sala, depois, 'j6')).toEqual([{ tipo: 'aviso', texto: 'Olha quem voltou: Duda!', falado: 'Olha quem voltou: Duda!', dupla: 1, ms: AVISO_MS }]);
    // Nomes longos: o curto no carimbo, o inteiro para o leitor de tela; sem nome na lista, "?".
    const visao = sala.ver('j6');
    const longo = sala.jogadores.map((j) => (j.id === 'j4' ? { ...j, nome: 'Maria Eduarda' } : j));
    expect(anunciosNovos(visao, longo, depois)[0]!.anuncio).toMatchObject({ texto: 'Olha quem voltou: Maria!', falado: 'Olha quem voltou: Maria Eduarda!' });
    expect(anunciosNovos(visao, [], depois)[0]!.anuncio).toMatchObject({ texto: 'Olha quem voltou: ?!' });
  });

  it('lerVolta: só o aviso de volta da própria sala, com os campos certos', () => {
    const certo = { tipo: 'voltou', jogador: 'j4', como: 'nome', foraMs: 0 };
    expect(lerVolta({ de: 'sala', em: 5, dados: certo })).toEqual({ jogador: 'j4', como: 'nome', foraMs: 0, em: 5 });
    expect(lerVolta({ de: 'sala', em: 5, dados: { ...certo, como: 'chave', foraMs: 20_000 } })).toMatchObject({ como: 'chave', foraMs: 20_000 });
    expect(lerVolta({ de: 'j2', em: 5, dados: certo })).toBeNull();
    for (const dados of [null, 'voltou', 7, { ...certo, tipo: 'tomate' }, { ...certo, jogador: 4 }, { ...certo, como: 'porta' }, { ...certo, foraMs: '1' }]) {
      expect(lerVolta({ de: 'sala', em: 5, dados })).toBeNull();
    }
  });

  it('pela chave: só de quem está sentado e ficou fora a tolerância inteira (a mesa chegou a parar)', () => {
    const sala = new Queda().comecar();
    const visao = sala.ver('j1');
    expect(anuncioDaVolta(volta('j4', 'chave', TOLERANCIA_DE_SAIDA_MS), -1, visao, sala.jogadores)).toEqual({
      n: -1,
      em: INICIO + 7,
      anuncio: { tipo: 'aviso', texto: 'Olha quem voltou: Duda!', falado: 'Olha quem voltou: Duda!', dupla: 1, ms: AVISO_MS },
    });
    // Voltou antes (tela bloqueada por um instante): nada para ninguém.
    expect(anuncioDaVolta(volta('j4', 'chave', TOLERANCIA_DE_SAIDA_MS - 1), -1, visao, sala.jogadores)).toBeNull();
    // Quem assiste e volta pela chave: nada (não importa à mesa).
    expect(anuncioDaVolta(volta('j5', 'chave', 60_000), -1, visao, sala.jogadores)).toBeNull();
  });

  it('pelo nome: sempre, mesmo sem pausa (a proteção), de quem senta ou sentava; de quem só assiste, nada', () => {
    const sala = new Queda().comecar();
    expect(anuncioDaVolta(volta('j2', 'nome', 0), -2, sala.ver('j1'), sala.jogadores, 6)!.anuncio).toMatchObject({ texto: 'Olha quem voltou: Caio!', dupla: 1 });
    expect(anuncioDaVolta(volta('j6', 'nome', 0), -2, sala.ver('j1'), sala.jogadores)).toBeNull();
    // Duda caiu e Edu sentou: a Duda (ou quem digitou o nome dela) volta pelo nome e vira espectadora.
    sala.sair('j4').agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    expect(anuncioDaVolta(volta('j4', 'nome', 30_000), -3, sala.ver('j1'), sala.jogadores)!.anuncio).toMatchObject({ texto: 'Olha quem voltou: Duda!', dupla: 1 });
    // Pela chave, com o Edu no lugar: a Duda é só mais uma espectadora (ela lê "Edu está no seu lugar.").
    expect(anuncioDaVolta(volta('j4', 'chave', 30_000), -3, sala.ver('j1'), sala.jogadores)).toBeNull();
    // Sem nome na lista, "?".
    expect(anuncioDaVolta(volta('j4', 'nome', 0), -3, sala.ver('j1'), [])!.anuncio).toMatchObject({ texto: 'Olha quem voltou: ?!', falado: 'Olha quem voltou: ?!' });
  });

  it('fora da partida, nada (a mesa de arrumar já mostra quem está)', () => {
    const sala = new Queda();
    for (let i = 0; i < 4; i++) sala.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
    expect(anuncioDaVolta(volta('j4', 'nome', 0), -1, sala.ver('j1'), sala.jogadores)).toBeNull();
  });
});

describe('"Edu está assistindo" ([6], uma vez por pessoa, com a partida andando)', () => {
  it('quem passou a assistir de uma visão para a seguinte; quem já foi visto, não', () => {
    const sala = new Queda().comecar();
    sala.jogadores = sala.jogadores.filter((j) => j.id !== 'j6');
    const antes = sala.ver('j1');
    sala.jogadores = [...sala.jogadores, { id: 'j6', nome: 'Fabi', conectado: true }];
    const agora = sala.ver('j1');
    expect(chegaramParaAssistir(antes, agora, new Set(['j5']))).toEqual(['j6']);
    expect(chegaramParaAssistir(antes, agora, new Set(['j5', 'j6']))).toEqual([]);
    // A primeira visão (a tela acabou de abrir) e a mesa de arrumar não anunciam ninguém.
    expect(chegaramParaAssistir(null, agora, new Set())).toEqual([]);
    expect(chegaramParaAssistir({ ...antes, fase: 'mesa' }, agora, new Set())).toEqual([]);
    expect(chegaramParaAssistir(antes, { ...agora, fase: 'fim' }, new Set())).toEqual([]);
    // Quem já estava assistindo na anterior também não.
    expect(chegaramParaAssistir(agora, agora, new Set())).toEqual([]);
  });

  it('quem deu o lugar e quem sentava num lugar e voltou não são anunciados como "assistindo"', () => {
    const sala = new Queda().comecar();
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    const antes = sala.ver('j1');
    sala.agir('j2', { tipo: 'cederLugar' });
    expect(chegaramParaAssistir(antes, sala.ver('j1'), new Set(['j5', 'j6']))).toEqual([]);
    // Duda cai, Fabi senta; Duda volta e assiste: é "Olha quem voltou", não "Duda está assistindo".
    sala.sair('j4');
    const semDuda = sala.ver('j1');
    sala.agir('j6', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    expect(chegaramParaAssistir(semDuda, sala.ver('j1'), new Set(['j2', 'j5', 'j6']))).toEqual([]);
  });

  it('o carimbo pequeno, sem forma de dupla: o nome curto; o inteiro para o leitor de tela', () => {
    const jogadores = [{ id: 'j9', nome: 'Edu Fernandes', conectado: true }];
    expect(avisoDeQuemAssiste('j9', jogadores)).toEqual({ tipo: 'aviso', texto: 'Edu está assistindo', falado: 'Edu Fernandes está assistindo.', ms: AVISO_MS });
    expect(avisoDeQuemAssiste('j8', jogadores, 6)).toMatchObject({ texto: '? está assistindo', falado: '? está assistindo.' });
  });
});

describe('quem arruma a mesa caiu ([14], [19])', () => {
  it('na partida: "Caio pode encerrar a partida." em todos; no celular do Caio, "Agora você…"', () => {
    const sala = new Queda().comecar();
    const antes = sala.ver('j3');
    sala.sair('j1');
    // A Ana estava sentada: a mesa parou e a linha vai na faixa da pausa, sem aviso por cima.
    expect(sala.ver('j3').esperando).toEqual([0]);
    expect(avisoDeAnfitriao(antes, sala.ver('j3'), sala.jogadores)).toBeNull();
    expect(faixaDaPausa(sala.ver('j3'), sala.jogadores, '4821')!.extras).toContain('Caio pode encerrar a partida.');
    // Sem a mesa parada (quem arrumava só assistia), o aviso.
    const semPausa = (visao: VisaoDoTruco) => ({ ...visao, esperando: [] });
    expect(avisoDeAnfitriao(antes, semPausa(sala.ver('j3')), sala.jogadores)).toBe('Caio pode encerrar a partida.');
    expect(avisoDeAnfitriao(sala.ver('j2'), semPausa(sala.ver('j2')), sala.jogadores)).toBeNull();
    expect(avisoDeAnfitriao({ ...antes, eu: 'j2' }, semPausa(sala.ver('j2')), sala.jogadores)).toBe('Agora você pode encerrar a partida.');
    // Fora há menos da tolerância: o papel não pula.
    sala.voltar('j1').sair('j1', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(avisoDeAnfitriao(antes, sala.ver('j3'), sala.jogadores)).toBeNull();
  });

  it('na mesa de arrumar e no fim: "Caio agora arruma a mesa."; quando a Ana volta, o papel volta sem aviso', () => {
    const sala = new Queda();
    for (let i = 0; i < 4; i++) sala.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
    const antes = sala.ver('j3');
    sala.sair('j1');
    const depois = sala.ver('j3');
    expect(avisoDeAnfitriao(antes, depois, sala.jogadores)).toBe('Caio agora arruma a mesa.');
    expect(avisoDeAnfitriao(antes, sala.ver('j2'), sala.jogadores)).toBe('Agora você arruma a mesa.');
    sala.voltar('j1');
    expect(avisoDeAnfitriao(depois, sala.ver('j3'), sala.jogadores)).toBeNull();
    // A primeira visão, a sala sem ninguém e um anfitrião sem nome na lista.
    expect(avisoDeAnfitriao(null, depois, sala.jogadores)).toBeNull();
    expect(avisoDeAnfitriao(antes, { ...depois, anfitriao: null }, sala.jogadores)).toBeNull();
    expect(avisoDeAnfitriao(antes, { ...depois, anfitriao: 'j9' }, sala.jogadores)).toBe('? agora arruma a mesa.');
  });
});

describe('os avisos curtos do último evento: encerrou e a visão das mãos ([2], [14])', () => {
  it('"Ana desligou a visão das mãos para quem assiste." e "ligou"; "Ana encerrou a partida."', () => {
    const sala = new Queda().comecar();
    expect(avisoDoEvento(sala.ver('j5'), sala.jogadores)).toBeNull();
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    const desligou = sala.estado.eventos.at(-1)!;
    expect(avisoDoEvento(sala.ver('j5'), sala.jogadores)).toEqual({ n: desligou.n, em: desligou.em, texto: 'Ana desligou a visão das mãos para quem assiste.' });
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: true });
    expect(avisoDoEvento(sala.ver('j5'), sala.jogadores)!.texto).toBe('Ana ligou a visão das mãos para quem assiste.');
    sala.agir('j1', { tipo: 'encerrar' });
    expect(avisoDoEvento(sala.ver('j5'), sala.jogadores)!.texto).toBe('Ana encerrou a partida.');
    // Sem o nome de quem arruma: "Quem arruma a mesa".
    expect(avisoDoEvento(sala.ver('j5'), [])!.texto).toBe('Quem arruma a mesa encerrou a partida.');
  });
});

describe('a faixa da mesa parada ([14])', () => {
  it('um fora: o nome inteiro, "quando voltar"; sem ninguém assistindo, quem pode entrar com o código', () => {
    const sala = new Queda().comecar();
    sala.jogadores = sala.jogadores.filter((j) => j.id !== 'j5' && j.id !== 'j6');
    expect(faixaDaPausa(sala.ver('j1'), sala.jogadores, '4821')).toBeNull();
    sala.sair('j4', TOLERANCIA_DE_SAIDA_MS - 1);
    expect(faixaDaPausa(sala.ver('j1'), sala.jogadores, '4821')).toBeNull();
    sala.sair('j4');
    expect(faixaDaPausa(sala.ver('j1'), sala.jogadores, '4821')).toEqual({
      lugares: [3],
      nomes: ['Duda'],
      reticencias: true,
      continua: 'O jogo continua quando voltar.',
      extras: ['Alguém pode entrar com o código 4821 e sentar no lugar.'],
    });
  });

  it('dois fora: os nomes curtos, "quando voltarem"; com alguém assistindo, sem a linha do código', () => {
    const sala = new Queda().comecar();
    sala.jogadores = sala.jogadores.map((j) => (j.id === 'j2' ? { ...j, nome: 'Caio Henrique Barros' } : j.id === 'j4' ? { ...j, nome: 'Maximiliano' } : j));
    sala.sair('j2').sair('j4');
    expect(faixaDaPausa(sala.ver('j5'), sala.jogadores, '4821', 6)).toEqual({
      lugares: [1, 3],
      nomes: ['Caio', 'Maxim…'],
      reticencias: false,
      continua: 'O jogo continua quando voltarem.',
      extras: [],
    });
  });

  it('quem arrumava caiu: "Caio pode encerrar a partida." (no celular do Caio, "Agora você…"); sem nome, "?"', () => {
    const sala = new Queda().comecar().sair('j1');
    expect(faixaDaPausa(sala.ver('j3'), sala.jogadores, '4821')!.extras).toEqual(['Caio pode encerrar a partida.']);
    expect(faixaDaPausa(sala.ver('j2'), sala.jogadores, '4821')!.extras).toEqual(['Agora você pode encerrar a partida.']);
    const semNomes = faixaDaPausa({ ...sala.ver('j3'), anfitriao: 'j9' }, sala.jogadores.slice(0, 1), '4821')!;
    expect(semNomes.nomes).toEqual(['Ana']);
    expect(semNomes.extras).toEqual(['? pode encerrar a partida.']);
    expect(faixaDaPausa({ ...sala.ver('j3'), lugares: sala.ver('j3').lugares.map((l) => ({ ...l, id: l.id === 'j1' ? 'j9' : l.id })) }, sala.jogadores, '4821')!.nomes).toEqual(['?']);
  });

  it('fora da partida, nada', () => {
    const sala = new Queda().comecar().sair('j4');
    expect(faixaDaPausa({ ...sala.ver('j1'), fase: 'fim' }, sala.jogadores, '4821')).toBeNull();
  });
});

describe('pedir o lugar: o balão de quem está no lugar e o pedido de quem assiste ([14])', () => {
  it('"Edu quer o lugar." · Dar o lugar, só no celular de quem está no lugar pedido', () => {
    const sala = new Queda().comecar();
    expect(pedidoParaMim(sala.ver('j2'), sala.jogadores)).toBeNull();
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    expect(pedidoParaMim(sala.ver('j2'), sala.jogadores)).toEqual({ texto: 'Edu quer o lugar.', dar: 'Dar o lugar', deVolta: false });
    for (const id of ['j1', 'j3', 'j4', 'j5', 'j6']) expect(pedidoParaMim(sala.ver(id), sala.jogadores)).toBeNull();
    // Quem pediu saiu da sala (mesmo na tolerância): a sala não deixaria dar o lugar.
    sala.sair('j5', 1_000);
    expect(pedidoParaMim(sala.ver('j2'), sala.jogadores)).toBeNull();
    sala.voltar('j5');
    // Respondido "Continuar jogando": o balão some.
    sala.agir('j2', { tipo: 'manterLugar' });
    expect(pedidoParaMim(sala.ver('j2'), sala.jogadores)).toBeNull();
    // Sem nome na lista; fora da partida.
    sala.agora += ESPERA_PARA_PEDIR_DE_NOVO_MS;
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    expect(pedidoParaMim(sala.ver('j2'), [...sala.jogadores.filter((j) => j.id !== 'j5'), { id: 'j5', nome: '', conectado: true }])!.texto).toBe('? quer o lugar.');
    expect(pedidoParaMim({ ...sala.ver('j2'), fase: 'fim' }, sala.jogadores)).toBeNull();
  });

  it('a Duda pede de volta: "Duda quer o lugar de volta." · Devolver', () => {
    const sala = new Queda().comecar().sair('j4');
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4').agir('j4', { tipo: 'pedirLugar', lugar: 3 });
    expect(pedidoParaMim(sala.ver('j5'), sala.jogadores, 6)).toEqual({ texto: 'Duda quer o lugar de volta.', dar: 'Devolver', deVolta: true });
  });

  it('o meu pedido, enquanto assisto: esperando; recusado, 30 s de espera; depois, nada', () => {
    const sala = new Queda().comecar();
    expect(meuPedidoDeLugar(sala.ver('j5'), sala.jogadores, sala.agora)).toBeNull();
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    expect(meuPedidoDeLugar(sala.ver('j5'), sala.jogadores, sala.agora)).toEqual({ tipo: 'esperando', lugar: 1, texto: 'Esperando Caio responder…' });
    expect(meuPedidoDeLugar(sala.ver('j6'), sala.jogadores, sala.agora)).toBeNull();
    sala.agir('j2', { tipo: 'manterLugar' });
    const recusadoEm = sala.agora;
    expect(meuPedidoDeLugar(sala.ver('j5'), sala.jogadores, recusadoEm + 1_000)).toEqual({
      tipo: 'recusado',
      lugar: 1,
      texto: 'Caio vai continuar. Você pode pedir de novo.',
      ate: recusadoEm + ESPERA_PARA_PEDIR_DE_NOVO_MS,
    });
    expect(meuPedidoDeLugar(sala.ver('j5'), sala.jogadores, recusadoEm + ESPERA_PARA_PEDIR_DE_NOVO_MS)).toBeNull();
    // Sem nome na lista; sentado; fora da partida.
    expect(meuPedidoDeLugar(sala.ver('j5'), sala.jogadores.filter((j) => j.id !== 'j2'), recusadoEm)!.texto).toBe('? vai continuar. Você pode pedir de novo.');
    expect(meuPedidoDeLugar({ ...sala.ver('j5'), meuLugar: 0 }, sala.jogadores, recusadoEm)).toBeNull();
    expect(meuPedidoDeLugar({ ...sala.ver('j5'), fase: 'fim' }, sala.jogadores, recusadoEm)).toBeNull();
  });

  it('"Edu está no seu lugar." para quem voltou; com o Edu fora, nada (dá para sentar direto)', () => {
    const sala = new Queda().comecar();
    expect(quemEstaNoMeuLugar(sala.ver('j1'), sala.jogadores)).toBeNull();
    expect(quemEstaNoMeuLugar(sala.ver('j5'), sala.jogadores)).toBeNull();
    sala.sair('j4').agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    expect(quemEstaNoMeuLugar(sala.ver('j4'), sala.jogadores)).toEqual({ lugar: 3, texto: 'Edu está no seu lugar.' });
    expect(quemEstaNoMeuLugar(sala.ver('j6'), sala.jogadores)).toBeNull();
    expect(quemEstaNoMeuLugar(sala.ver('j4'), sala.jogadores.map((j) => (j.id === 'j5' ? { ...j, nome: '' } : j)))!.texto).toBe('? está no seu lugar.');
    sala.sair('j5');
    expect(quemEstaNoMeuLugar(sala.ver('j4'), sala.jogadores)).toBeNull();
    expect(quemEstaNoMeuLugar({ ...sala.ver('j4'), fase: 'fim' }, sala.jogadores)).toBeNull();
  });
});

describe('carimbos pequenos de fontes diferentes, um depois do outro', () => {
  it('o aviso que chega com o lugar ocupado espera; o que não é aviso não espera', () => {
    const aviso = { n: -1, em: 100, anuncio: { tipo: 'aviso', texto: 'Edu está assistindo', falado: '', ms: AVISO_MS } } as const;
    const fim = { n: 9, em: 100, anuncio: { tipo: 'fim', texto: 'x', dupla: null, tentos: null, falado: 'x' } } as const;
    expect(espalharAvisos([aviso, fim], 500)).toEqual({ anuncios: [{ ...aviso, em: 500 }, fim], livre: 500 + AVISO_MS + 200 });
    expect(espalharAvisos([fim])).toEqual({ anuncios: [fim], livre: -Infinity });
  });
});

describe('"Duda B" não vira "Duda" nos avisos de lugar ([14])', () => {
  it('quem perdeu a identidade e entrou com outro nome: "Duda B quer o lugar." e "Duda B entrou no lugar de Edu"', () => {
    const sala = new Queda().comecar().sair('j4');
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    sala.jogadores = [...sala.jogadores, { id: 'j7', nome: 'Duda B', conectado: true }];
    sala.agir('j7', { tipo: 'pedirLugar', lugar: 3 });
    expect(pedidoParaMim(sala.ver('j5'), sala.jogadores)).toEqual({ texto: 'Duda B quer o lugar.', dar: 'Dar o lugar', deVolta: false });
    expect(avisoDeQuemAssiste('j7', sala.jogadores).texto).toBe('Duda B está assistindo');
    const depois = ultimoEvento(sala.ver());
    sala.agir('j5', { tipo: 'cederLugar' });
    expect(anuncios(sala, depois, 'j1')).toEqual([{ tipo: 'aviso', texto: 'Duda B entrou no lugar de Edu', falado: 'Duda B entrou no lugar de Edu.', dupla: 1, ms: AVISO_MS }]);
    // A Duda de verdade continua "Duda", e ainda pode pedir o lugar de volta (agora à Duda B).
    expect(avisoDeQuemAssiste('j4', sala.jogadores).texto).toBe('Duda está assistindo');
    expect(quemEstaNoMeuLugar(sala.ver('j4'), sala.jogadores)).toEqual({ lugar: 3, texto: 'Duda B está no seu lugar.' });
    expect(quemEstaNoMeuLugar(sala.ver('j5'), sala.jogadores)).toBeNull();
  });
});
