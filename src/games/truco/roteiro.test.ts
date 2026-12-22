import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, type Jogador } from '../../core/sala/contrato';
import { ATRASO_COMUM_MS, ATRASO_COM_SOM_MS, ATRASO_MAXIMO_MS, ultimoEvento } from './anuncios';
import { VAZA_NA_MESA_MS } from './consultas';
import { mulberry32 } from './motor/baralho';
import { BARALHO, type Carta } from './motor/cartas';
import { estadoInicial, regrasDoTruco } from './regras';
import {
  CARTAS_DADAS,
  DAR_DEPOIS_MS,
  ENTRE_CARTAS_DADAS_MS,
  ENTRE_RISCOS_MS,
  GIZ_DEPOIS_MS,
  RECOLHER_MS,
  VAZA_DEPOIS_MS,
  VIBRA,
  VIRA_DEPOIS_MS,
  VOLUME_DA_CARTA_DOS_OUTROS,
  VOO_DA_CARTA_MS,
  VOO_MINIMO_MS,
  batidaDaCarta,
  ficouMinhaVez,
  gizDaLousa,
  giroDoVoo,
  mesaParou,
  momentoDoToque,
  roteiroDosEventos,
  somDoGrito,
  toqueDaVolta,
  toqueDoFimDaPartida,
  vooDaCarta,
  volumeDaBatida,
  type Toque,
} from './roteiro';
import type { EstadoDoTruco, EventoVisivel, VisaoDoTruco } from './tipos';

/**
 * O roteiro dos efeitos da mesa (plano da Fase 5, etapa 11), sobre visões de verdade: j1 Ana
 * (lugar 0) e j3 Bia (2), dupla azul; j2 Caio (1) e j4 Duda (3), dupla laranja; j5 Edu assiste. Com
 * a vira J, as manilhas são os K: Kp o zap, Kc copas.
 */
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu'];
const INICIO = 1_766_000_000_000;

class Sala {
  estado: EstadoDoTruco = estadoInicial();
  agora = INICIO;
  jogadores: Jogador[] = NOMES.map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  aleatorio = mulberry32(7);

  agir(autor: string, acao: unknown): this {
    this.estado = regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), { autor, jogadores: this.jogadores, agora: this.agora, aleatorio: this.aleatorio });
    return this;
  }

  /** Começa com a mão dada por um baralho conhecido: `maos[lugar]` e a `vira`, o mão no lugar 0. */
  comecarCom(maos: Carta[][], vira: Carta, placar: [number, number] = [0, 0]): this {
    for (let i = 0; i < 4; i++) this.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
    this.agir('j1', { tipo: 'comecar' });
    const usadas = new Set([...maos.flat(), vira]);
    this.estado = {
      ...this.estado,
      placar,
      maoInicial: 0,
      mao: {
        ...(this.estado.mao as NonNullable<EstadoDoTruco['mao']>),
        vira,
        maos: maos.map((m) => [...m]),
        monte: BARALHO.filter((c) => !usadas.has(c)),
        vez: 0,
        vazas: [{ abriu: 0, jogadas: [], vencedor: null }],
      },
    };
    return this;
  }

  jogar(lugar: number, indice: number, coberta = false): this {
    return this.agir(`j${lugar + 1}`, { tipo: 'jogar', indice, coberta, seq: this.estado.seq });
  }

  pedir(lugar: number): this {
    return this.agir(`j${lugar + 1}`, { tipo: 'pedir', seq: this.estado.seq });
  }

  responder(lugar: number, resposta: string): this {
    return this.agir(`j${lugar + 1}`, { tipo: 'responder', resposta, seq: this.estado.seq });
  }

  ver(id = 'j5'): VisaoDoTruco {
    return regrasDoTruco.visao(this.estado, id, this.jogadores, this.agora);
  }
}

const MAOS: Carta[][] = [
  ['Kp', '3c', '6e'],
  ['5o', '7o', 'Qe'],
  ['Kc', '4e', '2o'],
  ['2e', 'Ao', 'Jc'],
];

/** Só o som, a vibração e o efeito de cada toque, com o ponto relativo ao `em` do evento. */
function resumo(toques: readonly Toque[], visao: VisaoDoTruco) {
  const em = new Map(visao.eventos.map((e) => [e.n, e.em]));
  return toques.map((t) => ({ som: t.som, depois: t.ponto - em.get(t.n)!, vibrar: t.vibrar, efeito: t.efeito }));
}

describe('quando (5.1): o ponto comum e os cortes por atraso', () => {
  it('antes do ponto, espera; até 600 ms depois, com som; até 3 s, só a imagem; depois, nada', () => {
    expect(momentoDoToque(1_000, 900)).toEqual({ tipo: 'esperar', ms: 100 });
    expect(momentoDoToque(1_000, 1_000)).toEqual({ tipo: 'agora', som: true });
    expect(momentoDoToque(1_000, 1_000 + ATRASO_COM_SOM_MS)).toEqual({ tipo: 'agora', som: true });
    expect(momentoDoToque(1_000, 1_001 + ATRASO_COM_SOM_MS)).toEqual({ tipo: 'agora', som: false });
    expect(momentoDoToque(1_000, 1_000 + ATRASO_MAXIMO_MS)).toEqual({ tipo: 'agora', som: false });
    expect(momentoDoToque(1_000, 1_001 + ATRASO_MAXIMO_MS)).toEqual({ tipo: 'pular' });
  });
});

describe('dar as cartas (5.3, 5.6)', () => {
  it('a mão dada: embaralhar na hora, as 12 cartas a partir do mão, a vira no fim', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const v = sala.ver();
    expect(resumo(roteiroDosEventos(v, 0), v)).toEqual([
      { som: 'embaralhar', depois: 0, vibrar: null, efeito: null },
      { som: 'dar', depois: DAR_DEPOIS_MS, vibrar: null, efeito: { tipo: 'dar', primeiro: 0 } },
      { som: 'vira', depois: VIRA_DEPOIS_MS, vibrar: null, efeito: null },
    ]);
    expect(VIRA_DEPOIS_MS).toBeGreaterThan(DAR_DEPOIS_MS + (CARTAS_DADAS - 1) * ENTRE_CARTAS_DADAS_MS);
  });

  it('a 1ª mão da revanche (e do Começar depois de Mudar a mesa): o fim da partida de antes ainda está na visão e não engole o dar', () => {
    const v = new Sala().comecarCom(MAOS, 'Jo').ver();
    const deu: EventoVisivel = { ...v.eventos.find((e) => e.tipo === 'deu')!, n: 40 };
    const base = { seq: deu.seq - 1, em: deu.em - 5_000 };
    const antes: EventoVisivel[] = [
      { ...base, n: 37, tipo: 'fimDaMao', vencedor: 0, tentos: 1 },
      { ...base, n: 38, tipo: 'fimDaPartida', vencedor: 0, jogaram: ['j1', 'j2', 'j3', 'j4'] },
      { ...deu, n: 39, tipo: 'sentou', lugar: 1, quem: 'j5', saiu: 'j2' },
    ];
    const revanche = { ...v, eventos: [...antes, deu] };
    expect(roteiroDosEventos(revanche, 0).map((t) => t.som)).toEqual(['giz', 'sentou', 'embaralhar', 'dar', 'vira']);
    expect(roteiroDosEventos(revanche, 38).map((t) => t.som)).toEqual(['sentou', 'embaralhar', 'dar', 'vira']);
  });

  it('um `deu` de mão que já foi não dá de novo; sem mão na mesa, também não', () => {
    const v = new Sala().comecarCom(MAOS, 'Jo').ver();
    const deu = v.eventos.find((e) => e.tipo === 'deu')!;
    const velho: EventoVisivel = { ...deu, n: deu.n + 1 };
    expect(roteiroDosEventos({ ...v, eventos: [deu, velho] }, 0).filter((t) => t.n === deu.n)).toEqual([]);
    expect(roteiroDosEventos({ ...v, mao: null }, 0)).toEqual([]);
  });
});

describe('os gritos e as respostas ([8], 5.6, 5.7)', () => {
  it('TRUCO!: o grito no ponto comum; vibra só a dupla desafiada', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const depois = ultimoEvento(sala.ver());
    sala.agora += 500;
    sala.pedir(0);
    const toque = { som: 'truco', depois: ATRASO_COMUM_MS, efeito: null };
    expect(resumo(roteiroDosEventos(sala.ver('j2'), depois), sala.ver('j2'))).toEqual([{ ...toque, vibrar: VIBRA.pedido }]);
    expect(resumo(roteiroDosEventos(sala.ver('j4'), depois), sala.ver('j4'))).toEqual([{ ...toque, vibrar: VIBRA.pedido }]);
    expect(resumo(roteiroDosEventos(sala.ver('j3'), depois), sala.ver('j3'))).toEqual([{ ...toque, vibrar: null }]);
    expect(resumo(roteiroDosEventos(sala.ver('j5'), depois), sala.ver('j5'))).toEqual([{ ...toque, vibrar: null }]);
  });

  it('a escada: SEIS!, NOVE!, DOZE! (e o truco para um valor estranho)', () => {
    expect([3, 6, 9, 12, 7].map(somDoGrito)).toEqual(['truco', 'seis', 'nove', 'doze', 'truco']);
  });

  it('ACEITO! toca o acorde; CORRO, o assobio e as cartas de quem correu viram, e os tentos a giz', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').pedir(0);
    let depois = ultimoEvento(sala.ver());
    sala.responder(1, 'aceito');
    expect(resumo(roteiroDosEventos(sala.ver(), depois), sala.ver())).toEqual([{ som: 'aceito', depois: ATRASO_COMUM_MS, vibrar: null, efeito: null }]);

    const correu = new Sala().comecarCom(MAOS, 'Jo').pedir(0);
    depois = ultimoEvento(correu.ver());
    correu.responder(1, 'corro');
    // Ana e Bia levam 1: o giz é delas, e quem é da dupla delas sente no primeiro risco.
    expect(resumo(roteiroDosEventos(correu.ver('j1'), depois), correu.ver('j1'))).toEqual([
      { som: 'corro', depois: ATRASO_COMUM_MS, vibrar: null, efeito: { tipo: 'correu', dupla: 1 } },
      { som: 'giz', depois: ATRASO_COMUM_MS + GIZ_DEPOIS_MS, vibrar: VIBRA.ganhou, efeito: null },
    ]);
    expect(roteiroDosEventos(correu.ver('j2'), depois).map((t) => t.vibrar)).toEqual([null, null]);
  });

  it('a mão de onze: o coração para todos, a vibração só para a dupla com 11; jogar é o "pam!", correr vira as cartas', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo', [11, 4]);
    sala.estado = { ...sala.estado, mao: { ...sala.estado.mao!, especial: 'onze', decisaoOnze: 0 } };
    const onze: EventoVisivel = { n: 90, seq: sala.estado.seq, em: INICIO, tipo: 'onze', dupla: 0 };
    const com = (v: VisaoDoTruco, ...eventos: EventoVisivel[]) => roteiroDosEventos({ ...v, eventos }, 0);
    expect(com(sala.ver('j1'), onze)).toMatchObject([{ som: 'maoDeOnze', vibrar: VIBRA.onze }]);
    expect(com(sala.ver('j2'), onze)).toMatchObject([{ som: 'maoDeOnze', vibrar: null }]);
    expect(com(sala.ver(), { n: 91, seq: 1, em: INICIO, tipo: 'decidiu', lugar: 2, jogar: true })).toMatchObject([{ som: 'aceito', efeito: null }]);
    expect(com(sala.ver(), { n: 91, seq: 1, em: INICIO, tipo: 'decidiu', lugar: 2, jogar: false })).toMatchObject([{ som: 'corro', efeito: { tipo: 'correu', dupla: 0 } }]);
    expect(com(sala.ver(), { n: 92, seq: 1, em: INICIO, tipo: 'ferro' })).toMatchObject([{ som: 'maoDeFerro', vibrar: null }]);
  });
});

describe('uma jogada, uma resposta (5.2)', () => {
  it('a vaza aos 450 ms com a vencedora em destaque; no meio da mão, ela sai deslizando para quem levou', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').jogar(0, 1).jogar(1, 0).jogar(2, 1);
    const depois = ultimoEvento(sala.ver());
    sala.jogar(3, 0);
    // A 1ª vaza: 3c de Ana, 5o, 4e, 2e de Duda: Ana leva (3 > 2).
    const v = sala.ver();
    expect(resumo(roteiroDosEventos(v, depois), v)).toEqual([
      { som: 'vaza', depois: ATRASO_COMUM_MS + VAZA_DEPOIS_MS, vibrar: null, efeito: { tipo: 'destaque', vaza: 0, lugares: [0] } },
      { som: null, depois: VAZA_NA_MESA_MS - RECOLHER_MS, vibrar: null, efeito: { tipo: 'recolher', vaza: 0, para: 0 } },
    ]);
  });

  it('melou: o `melou` no lugar da vaza, e a vaza some sem ir para ninguém', () => {
    const sala = new Sala().comecarCom(
      [
        ['3c', 'Ae', '4o'],
        ['3o', '5c', '4c'],
        ['6e', '7c', '4e'],
        ['6p', '7e', '5e'],
      ],
      'Jo',
    );
    sala.jogar(0, 0).jogar(1, 0).jogar(2, 0);
    const depois = ultimoEvento(sala.ver());
    sala.jogar(3, 0);
    expect(roteiroDosEventos(sala.ver(), depois).map((t) => [t.som, t.efeito])).toEqual([
      ['melou', { tipo: 'destaque', vaza: 0, lugares: [] }],
      [null, { tipo: 'recolher', vaza: 0, para: null }],
    ]);
  });

  it('a última carta da mão: a vaza (sem recolher: fica até a mão nova) e o giz de cada tento, 90 ms entre eles', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo').pedir(0).responder(1, 'aceito');
    for (const [lugar, indice] of [
      [0, 1],
      [1, 0],
      [2, 1],
      [3, 0],
      [0, 0],
      [1, 1],
      [2, 0],
    ] as const) {
      sala.jogar(lugar, indice);
    }
    const depois = ultimoEvento(sala.ver('j3'));
    sala.jogar(3, 1);
    expect(sala.estado.mao!.fim).toMatchObject({ vencedor: 0, tentos: 3 });
    const v = sala.ver('j3');
    expect(resumo(roteiroDosEventos(v, depois), v)).toEqual([
      { som: 'vaza', depois: ATRASO_COMUM_MS + VAZA_DEPOIS_MS, vibrar: null, efeito: { tipo: 'destaque', vaza: 1, lugares: [0] } },
      { som: 'giz', depois: ATRASO_COMUM_MS + GIZ_DEPOIS_MS, vibrar: VIBRA.ganhou, efeito: null },
      { som: 'giz', depois: ATRASO_COMUM_MS + GIZ_DEPOIS_MS + ENTRE_RISCOS_MS, vibrar: null, efeito: null },
      { som: 'giz', depois: ATRASO_COMUM_MS + GIZ_DEPOIS_MS + 2 * ENTRE_RISCOS_MS, vibrar: null, efeito: null },
    ]);
    // A lousa desenha os 3 tentos de Ana e Bia no ponto do giz.
    expect(gizDaLousa(v)).toEqual({ n: depois + 3, dupla: 0, tentos: 3, ponto: sala.agora + ATRASO_COMUM_MS + GIZ_DEPOIS_MS });
    // A mão nova: a lousa não desenha mais nada.
    sala.agora += 3_000;
    sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
    expect(gizDaLousa(sala.ver())).toBeNull();
  });

  it('melou nas três: o `melou` e nenhum giz; o fim da partida engole o resto da jogada', () => {
    const v = new Sala().comecarCom(MAOS, 'Jo').ver();
    const base = { seq: 1, em: INICIO };
    const melouTudo: EventoVisivel[] = [
      { ...base, n: 50, tipo: 'fimDaMao', vencedor: null, tentos: 0 },
      { ...base, n: 51, tipo: 'sentou', lugar: 1, quem: 'j5', saiu: 'j2' },
      { ...base, n: 52, tipo: 'encerrada' },
      { ...base, n: 53, tipo: 'visaoDosEspectadores', ver: false },
    ];
    expect(roteiroDosEventos({ ...v, eventos: melouTudo }, 0).map((t) => t.som)).toEqual(['sentou']);
    expect(gizDaLousa({ ...v, eventos: melouTudo })).toBeNull();
    const fim: EventoVisivel = { ...base, n: 54, tipo: 'fimDaPartida', vencedor: 0, jogaram: ['j1', 'j2', 'j3', 'j4'] };
    const ultima: EventoVisivel[] = [{ ...base, n: 52, tipo: 'vaza', vencedor: 0 }, { ...base, n: 53, tipo: 'fimDaMao', vencedor: 0, tentos: 3 }, fim];
    expect(roteiroDosEventos({ ...v, eventos: ultima }, 0)).toEqual([toqueDoFimDaPartida(fim)]);
    expect(toqueDoFimDaPartida(fim)).toEqual({ n: 54, ponto: INICIO + ATRASO_COMUM_MS, som: 'fimDaPartida', vibrar: VIBRA.fim, efeito: null });
  });

  it('a vaza de outra mão (veio um `deu` depois) ou que não fechou na visão: nenhum toque', () => {
    const v = new Sala().comecarCom(MAOS, 'Jo').ver();
    const vaza: EventoVisivel = { n: 40, seq: 1, em: INICIO, tipo: 'vaza', vencedor: 0 };
    const deu: EventoVisivel = { n: 41, seq: 1, em: INICIO, tipo: 'deu' };
    expect(roteiroDosEventos({ ...v, eventos: [vaza, deu] }, 0).filter((t) => t.n === 40)).toEqual([]);
    // Nenhuma vaza fechada na mão (a visão é de outro momento).
    expect(roteiroDosEventos({ ...v, eventos: [vaza] }, 0)).toEqual([]);
    expect(roteiroDosEventos({ ...v, mao: null, eventos: [vaza] }, 0)).toEqual([]);
  });

  it('o `jogou` não tem toque aqui (é do voo da carta); só os eventos depois de `depoisDe`', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const depois = ultimoEvento(sala.ver());
    sala.jogar(0, 0);
    expect(roteiroDosEventos(sala.ver(), depois)).toEqual([]);
    expect(roteiroDosEventos(sala.ver(), ultimoEvento(sala.ver()))).toEqual([]);
  });
});

describe('a carta que voa e bate (5.3, 5.6)', () => {
  it('pousa no ponto comum em todos os celulares: o voo encurta com a rede (até o mínimo); tarde para o som, voa muda; tarde demais, nada', () => {
    const ponto = 1_000 + ATRASO_COMUM_MS;
    /** Quando a carta pousa (relógio da sala), para o estado que chegou em `chegada`. */
    const pouso = (chegada: number) => {
      const v = vooDaCarta(1_000, chegada);
      return v.tipo === 'voar' ? { pousa: chegada + v.esperaMs + v.duracaoMs, duracaoMs: v.duracaoMs, som: v.som } : v;
    };
    // A rede atrasa de 0 a 90 ms: todos pousam juntos, no ponto comum, com o voo encurtado.
    for (const rede of [0, 30, 60, ATRASO_COMUM_MS - VOO_MINIMO_MS]) expect(pouso(1_000 + rede)).toEqual({ pousa: ponto, duracaoMs: ATRASO_COMUM_MS - rede, som: true });
    // O relógio do celular adiantado (o estado "chega antes" do `em`): o voo inteiro, esperando o ponto.
    expect(vooDaCarta(1_000, 900)).toEqual({ tipo: 'voar', esperaMs: ponto - VOO_DA_CARTA_MS - 900, duracaoMs: VOO_DA_CARTA_MS, som: true });
    // Tarde para voar até o ponto: o voo mínimo, logo que chega.
    expect(pouso(1_200)).toEqual({ pousa: 1_200 + VOO_MINIMO_MS, duracaoMs: VOO_MINIMO_MS, som: true });
    expect(pouso(ponto + ATRASO_COM_SOM_MS - VOO_MINIMO_MS)).toEqual({ pousa: ponto + ATRASO_COM_SOM_MS, duracaoMs: VOO_MINIMO_MS, som: true });
    expect(pouso(ponto + ATRASO_COM_SOM_MS - VOO_MINIMO_MS + 1)).toEqual({ pousa: ponto + ATRASO_COM_SOM_MS + 1, duracaoMs: VOO_MINIMO_MS, som: false });
    expect(vooDaCarta(1_000, ponto + ATRASO_MAXIMO_MS)).toMatchObject({ tipo: 'voar', som: false });
    expect(vooDaCarta(1_000, ponto + ATRASO_MAXIMO_MS + 1)).toEqual({ tipo: 'pular' });
  });

  it('comum bate; coberta só pousa; manilha dá o tapa; o zap, o zap; manilha em cima de manilha, a trombada', () => {
    const vira = 'Jo';
    expect(batidaDaCarta('3c', false, [], vira)).toBe('bater');
    expect(batidaDaCarta('3c', true, [], vira)).toBe('coberta');
    expect(batidaDaCarta(null, true, [], vira)).toBe('coberta');
    expect(batidaDaCarta('Kc', false, [{ lugar: 0, carta: '3c', coberta: false }], vira)).toBe('tapa');
    // Uma manilha coberta (ou de face escondida) não conta.
    expect(batidaDaCarta('Kc', false, [{ lugar: 0, carta: 'Ke', coberta: true }, { lugar: 1, carta: null, coberta: true }], vira)).toBe('tapa');
    expect(batidaDaCarta('Kc', false, [{ lugar: 0, carta: 'Ke', coberta: false }], vira)).toBe('trombada');
    expect(batidaDaCarta('Kp', false, [{ lugar: 0, carta: 'Ke', coberta: false }], vira)).toBe('zap');
  });

  it('a carta comum dos outros a 60%; a minha e as manilhas, inteiras', () => {
    expect(volumeDaBatida('bater', false)).toBe(VOLUME_DA_CARTA_DOS_OUTROS);
    expect(volumeDaBatida('coberta', false)).toBe(VOLUME_DA_CARTA_DOS_OUTROS);
    expect(volumeDaBatida('bater', true)).toBe(1);
    expect(volumeDaBatida('tapa', false)).toBe(1);
    expect(volumeDaBatida('zap', false)).toBe(1);
  });

  it('o giro do voo: até ±6°, o mesmo para o mesmo `seq`', () => {
    const giros = Array.from({ length: 200 }, (_, seq) => giroDoVoo(seq));
    expect(Math.min(...giros)).toBe(-6);
    expect(Math.max(...giros)).toBe(6);
    expect(giroDoVoo(41)).toBe(giroDoVoo(41));
  });
});

describe('o que não é evento: a vez, a mesa parada, quem voltou', () => {
  it('"Sua vez": só na passagem, nunca na primeira visão', () => {
    const sala = new Sala().comecarCom(MAOS, 'Jo');
    const ana = sala.ver('j1');
    const caio = sala.ver('j2');
    expect(ficouMinhaVez(null, ana)).toBe(false);
    sala.jogar(0, 0);
    // A vez passou de Ana para Caio: só o celular de Caio toca.
    expect(ficouMinhaVez(ana, sala.ver('j1'))).toBe(false);
    expect(ficouMinhaVez(caio, sala.ver('j2'))).toBe(true);
    expect(ficouMinhaVez(sala.ver('j2'), sala.ver('j2'))).toBe(false);
  });

  it('"Esperando…": quando a mesa para, na partida', () => {
    const v = new Sala().comecarCom(MAOS, 'Jo').ver();
    const parada = { ...v, esperando: [2] };
    expect(mesaParou(null, parada)).toBe(false);
    expect(mesaParou(v, parada)).toBe(true);
    expect(mesaParou(parada, { ...parada, esperando: [2, 3] })).toBe(false);
    expect(mesaParou(v, { ...parada, fase: 'fim' })).toBe(false);
  });

  it('"Olha quem voltou": o sininho, no ponto comum', () => {
    expect(toqueDaVolta(-3, INICIO)).toEqual({ n: -3, ponto: INICIO + ATRASO_COMUM_MS, som: 'sentou', vibrar: null, efeito: null });
  });
});
