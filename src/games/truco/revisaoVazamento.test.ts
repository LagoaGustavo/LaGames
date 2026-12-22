import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, AcaoInvalida, type Jogador } from '../../core/sala/contrato';
import { mulberry32 } from './motor/baralho';
import { BARALHO, ehCarta, type Carta } from './motor/cartas';
import { novaMao } from './motor/mao';
import { duplaDe } from './motor/placar';
import { estadoInicial, regrasDoTruco } from './regras';
import { INTERVALO_ENTRE_MAOS_MS, RECUSA_DE_OUTRO_LUGAR, TOLERANCIA_DE_SAIDA_MS, type EstadoDoTruco } from './tipos';

/**
 * Revisão final do Truco, lente "vazamento e regras" (21/12/2026): a prova do defeito achado.
 *
 * A visão de cada instante está certa (o "nunca vaza" de visao.test.ts confere isso). O que vaza é
 * a MEMÓRIA: quem teve um lugar nesta mão (deu o lugar, ou o perdeu ao cair) leva as cartas daquele
 * lugar para outro lugar na mesma mão, inclusive na dupla adversária, mesmo com "Quem assiste vê as
 * mãos" desligado (design 7.5: quem assiste com a opção desligada não sabe mão nenhuma). Nada na
 * sala recusa `pedirLugar`/`cederLugar`/`sentar` de quem já teve outro lugar na mão.
 *
 * O conserto (`sentaramNaMao` em regras.ts): com a opção desligada, quem teve um lugar nesta mão só
 * senta (ou pede) outro na próxima; voltar ao próprio lugar continua valendo. O passo que levaria a
 * pessoa ao outro lugar usa `tentar` e a recusa tem de ser a de `RECUSA_DE_OUTRO_LUGAR`; se um dia
 * ele passar, a conferência do que a pessoa sabe acusa o vazamento.
 *
 * A mesa: j1 Ana (lugar 0) e j3 Bia (2), dupla 0; j2 Caio (1) e j4 Duda (3), dupla 1; j5 Edu e
 * j6 Fabi assistem. Ana é a anfitriã.
 */
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu', 'Fabi'];
const INICIO = 1_766_000_000_000;

function baralhoPara(maos: Carta[][], vira: Carta, primeiro: number): Carta[] {
  const baralho: Carta[] = [];
  for (let k = 0; k < 12; k++) baralho.push(maos[(primeiro + k) % 4][Math.floor(k / 4)]);
  baralho.push(vira);
  const usadas = new Set(baralho);
  return [...baralho, ...BARALHO.filter((c) => !usadas.has(c))];
}

function cartasEm(valor: unknown, achadas: Set<string>): void {
  if (typeof valor === 'string') {
    if (ehCarta(valor)) achadas.add(valor);
  } else if (Array.isArray(valor)) {
    for (const item of valor) cartasEm(item, achadas);
  } else if (typeof valor === 'object' && valor !== null) {
    for (const item of Object.values(valor)) cartasEm(item, achadas);
  }
}

/** Uma sala que transmite a cada ação, como o Worker, e guarda o que cada um já recebeu nesta mão. */
class Sala {
  estado: EstadoDoTruco = estadoInicial();
  agora = INICIO;
  jogadores: Jogador[] = NOMES.map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  /** Por id, as cartas que já chegaram ao celular dele desde o último `deu`. */
  sabe = new Map<string, Set<string>>();

  agir(autor: string, acao: unknown): void {
    this.estado = regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), {
      autor,
      jogadores: this.jogadores,
      agora: this.agora,
      aleatorio: mulberry32(3),
    });
    this.transmitir();
  }

  /** Como `agir`, mas a recusa do conserto devolve false (qualquer outra recusa é erro do teste). */
  tentar(autor: string, acao: unknown): boolean {
    try {
      this.agir(autor, acao);
      return true;
    } catch (erro) {
      if (erro instanceof AcaoInvalida && erro.message === RECUSA_DE_OUTRO_LUGAR) return false;
      throw erro;
    }
  }

  transmitir(): void {
    for (const j of this.jogadores) {
      if (!j.conectado) continue;
      const conhecidas = this.sabe.get(j.id) ?? new Set<string>();
      cartasEm(regrasDoTruco.visao(this.estado, j.id, this.jogadores, this.agora), conhecidas);
      this.sabe.set(j.id, conhecidas);
    }
  }

  sair(id: string): void {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id, nome: j.nome, conectado: false, foraDesde: this.agora - TOLERANCIA_DE_SAIDA_MS } : j));
    this.transmitir();
  }

  voltar(id: string): void {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id, nome: j.nome, conectado: true } : j));
    this.transmitir();
  }

  /** Começa, com a mão escolhida e o placar escolhido, e a opção das mãos de quem assiste desligada (ou ligada). */
  comecar(maos: Carta[][], vira: Carta, placar: [number, number] = [0, 0], verMaos = false): void {
    for (let i = 0; i < 4; i++) this.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
    if (!verMaos) this.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    this.agir('j1', { tipo: 'comecar' });
    const mao = novaMao(baralhoPara(maos, vira, 0), 0, placar);
    this.estado = { ...this.estado, placar, maoInicial: 0, mao: { ...mao, fechouEm: null } };
    this.sabe.clear();
    this.transmitir();
  }

  /** As cartas que `id`, sentado, sabe e que ainda estão na mão de um adversário (a dupla de lá). */
  sabeDosAdversarios(id: string): string[] {
    const lugar = this.estado.lugares.indexOf(id);
    expect(lugar).toBeGreaterThanOrEqual(0);
    const conhecidas = this.sabe.get(id) ?? new Set<string>();
    return this.estado
      .mao!.maos.flatMap((cartas, l) => (duplaDe(l) === duplaDe(lugar) ? [] : cartas))
      .filter((c): c is Carta => c !== null && conhecidas.has(c));
  }
}

const MAOS: Carta[][] = [
  ['3o', '4o', '5o'],
  ['2p', '6o', '7o'],
  ['4c', '6c', 'Kc'],
  ['5c', 'Jo', 'Ko'],
];

describe('revisão: quem teve um lugar nesta mão não leva as cartas dele para outro lugar', () => {
  it('Ana dá o lugar ao Edu e pega o do Caio na mesma mão: joga contra a mão que acabou de ter', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c');
    // Ana (dupla 0) dá o lugar ao Edu; já como quem assiste (opção desligada), pede o do Caio, que dá.
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    sala.agir('j1', { tipo: 'cederLugar' });
    expect(sala.tentar('j1', { tipo: 'pedirLugar', lugar: 1 })).toBe(false);
    expect(sala.estado.lugares).toEqual(['j5', 'j2', 'j3', 'j4']);
    // Antes do conserto: Ana, já na dupla 1, sabia as 3 cartas do Edu (lugar 0), adversário.
    expect(sala.estado.pedidoDeLugar).toBeNull();
  });

  it('mão de onze: Ana vê a mão da Bia, dá o lugar e senta na outra dupla sabendo 6 cartas dos adversários', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c', [11, 5]);
    expect(sala.estado.mao!.decisaoOnze).toBe(0);
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    sala.agir('j1', { tipo: 'cederLugar' });
    expect(sala.tentar('j1', { tipo: 'pedirLugar', lugar: 3 })).toBe(false);
    expect(sala.estado.lugares).toEqual(['j5', 'j2', 'j3', 'j4']);
  });

  it('Duda cai, o Edu senta no lugar dela; Duda volta e senta no lugar da Bia, que caiu: a dupla 0 sabe a mão do Edu', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c');
    sala.sair('j4');
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    sala.sair('j3');
    expect(sala.tentar('j4', { tipo: 'sentar', lugar: 2 })).toBe(false);
    expect(sala.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j5']);
  });

  it('o pedido feito com a opção ligada não passa depois que o anfitrião a desliga', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c', [0, 0], true);
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    sala.agir('j1', { tipo: 'cederLugar' });
    sala.agir('j1', { tipo: 'pedirLugar', lugar: 1 });
    sala.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    expect(sala.tentar('j2', { tipo: 'cederLugar' })).toBe(false);
    expect(sala.estado.lugares).toEqual(['j5', 'j2', 'j3', 'j4']);
  });

  it('voltar para o próprio lugar continua valendo; na próxima mão, qualquer lugar', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c');
    // Duda cai, Edu senta no lugar dela; Duda volta e pede o seu de volta, e o Edu devolve.
    sala.sair('j4');
    sala.agir('j5', { tipo: 'sentar', lugar: 3 });
    sala.voltar('j4');
    sala.agir('j4', { tipo: 'pedirLugar', lugar: 3 });
    sala.agir('j5', { tipo: 'cederLugar' });
    expect(sala.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j4']);
    expect(sala.sabeDosAdversarios('j4')).toEqual([]);
    // O Edu, que teve o lugar 3, não senta no da Bia, que caiu, nesta mão.
    sala.sair('j3');
    expect(sala.tentar('j5', { tipo: 'sentar', lugar: 2 })).toBe(false);
    // A Fabi, que não sentou nesta mão, senta.
    expect(sala.tentar('j6', { tipo: 'sentar', lugar: 2 })).toBe(true);
    expect(sala.estado.lugares).toEqual(['j1', 'j2', 'j6', 'j4']);
    expect(sala.sabeDosAdversarios('j6')).toEqual([]);
    // A mão acaba (Caio corre de um truco) e a próxima é dada: o Edu já pode pedir outro lugar.
    sala.voltar('j3');
    const seq = sala.estado.seq;
    sala.agir('j1', { tipo: 'pedir', seq });
    sala.agir('j2', { tipo: 'responder', resposta: 'corro', seq: seq + 1 });
    sala.agora = (sala.estado.mao!.fechouEm as number) + INTERVALO_ENTRE_MAOS_MS;
    sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
    expect(sala.estado.sentaramNaMao).toEqual([['j1'], ['j2'], ['j6'], ['j4']]);
    expect(sala.tentar('j5', { tipo: 'pedirLugar', lugar: 1 })).toBe(true);
  });

  it('com a opção ligada (quem assiste já vê as 4 mãos), quem deu o lugar pode sentar em outro', () => {
    const sala = new Sala();
    sala.comecar(MAOS, '7c', [0, 0], true);
    sala.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    sala.agir('j1', { tipo: 'cederLugar' });
    expect(sala.tentar('j1', { tipo: 'pedirLugar', lugar: 1 })).toBe(true);
    sala.agir('j2', { tipo: 'cederLugar' });
    expect(sala.estado.lugares).toEqual(['j5', 'j1', 'j3', 'j4']);
  });
});
