import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, AcaoInvalida, type Jogador } from '../../core/sala/contrato';
import { mulberry32 } from './motor/baralho';
import { BARALHO, type Carta } from './motor/cartas';
import { novaMao } from './motor/mao';
import { anfitriao, estadoInicial, lerAcao, prazoDaMesa, regrasDoTruco } from './regras';
import {
  ESPERA_PARA_PEDIR_DE_NOVO_MS,
  EVENTOS_GUARDADOS,
  INTERVALO_ENTRE_MAOS_MS,
  TOLERANCIA_DE_SAIDA_MS,
  type EstadoDoTruco,
  type Evento,
} from './tipos';

/**
 * As regras online do Truco (design 7.4 e 7.6; plano da Fase 5, etapa 3): quem pode cada ação,
 * a tolerância de saída, a pausa, sentar/pedir/ceder o lugar, a fila, a revanche, o `seq` e o
 * `prazo`. A visão tem o seu próprio teste (visao.test.ts, com o "nunca vaza").
 *
 * A mesa dos testes: j1 Ana (lugar 0) e j3 Bia (2), dupla azul; j2 Caio (1) e j4 Duda (3), dupla
 * laranja; j5 Edu e j6 Fabi assistem. Ana criou a sala: é a anfitriã.
 */
const NOMES = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu', 'Fabi'];
const INICIO = 1_000_000;

/** O baralho que, dado a partir de `primeiro`, entrega `maos[lugar]` (na ordem) e a `vira`. */
function baralhoPara(maos: Carta[][], vira: Carta, primeiro: number): Carta[] {
  const baralho: Carta[] = [];
  for (let k = 0; k < 12; k++) baralho.push(maos[(primeiro + k) % 4][Math.floor(k / 4)]);
  baralho.push(vira);
  const usadas = new Set(baralho);
  return [...baralho, ...BARALHO.filter((c) => !usadas.has(c))];
}

class Mesa {
  estado: EstadoDoTruco = estadoInicial();
  agora = INICIO;
  jogadores: Jogador[];
  aleatorio = mulberry32(7);

  constructor(pessoas = 4) {
    this.jogadores = NOMES.slice(0, pessoas).map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  }

  private ctx(autor: string) {
    return { autor, jogadores: this.jogadores, agora: this.agora, aleatorio: this.aleatorio };
  }

  agir(autor: string, acao: unknown): EstadoDoTruco {
    this.estado = regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), this.ctx(autor));
    return this.estado;
  }

  /** A ação é recusada com `AcaoInvalida` (e a mensagem, se dada) e o estado não muda. */
  recusa(autor: string, acao: unknown, mensagem?: string | RegExp): void {
    const antes = this.estado;
    let erro: unknown;
    try {
      regrasDoTruco.aplicar(this.estado, regrasDoTruco.lerAcao(acao), this.ctx(autor));
    } catch (e) {
      erro = e;
    }
    expect(erro).toBeInstanceOf(AcaoInvalida);
    if (mensagem !== undefined) expect((erro as Error).message).toMatch(mensagem);
    expect(this.estado).toBe(antes);
  }

  /** `id` está ○ há `haMs`. */
  sair(id: string, haMs = 0): void {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id: j.id, nome: j.nome, conectado: false, foraDesde: this.agora - haMs } : j));
  }

  voltar(id: string): void {
    this.jogadores = this.jogadores.map((j) => (j.id === id ? { id: j.id, nome: j.nome, conectado: true } : j));
  }

  ver(id: string) {
    return regrasDoTruco.visao(this.estado, id, this.jogadores, this.agora);
  }

  sentarTodos(): void {
    for (let i = 0; i < 4; i++) this.agir(`j${i + 1}`, { tipo: 'sentar', lugar: i });
  }

  comecar(): EstadoDoTruco {
    this.sentarTodos();
    return this.agir('j1', { tipo: 'comecar' });
  }

  get mao() {
    return this.estado.mao!;
  }

  quemJoga(): string {
    return this.estado.lugares[this.mao.vez]!;
  }

  /** Troca a mão por uma montada (cartas e placar escolhidos), com `primeiro` de mão. */
  montar(maos: Carta[][], vira: Carta, primeiro: number, placar: [number, number] = [0, 0]): void {
    const mao = novaMao(baralhoPara(maos, vira, primeiro), primeiro, placar);
    this.estado = { ...this.estado, placar, maoInicial: primeiro, mao: { ...mao, fechouEm: null } };
  }

  /** Quem está na vez joga a primeira carta que tem. */
  jogarQualquer(): EstadoDoTruco {
    const indice = this.mao.maos[this.mao.vez].findIndex((c) => c !== null);
    return this.agir(this.quemJoga(), { tipo: 'jogar', indice, seq: this.estado.seq });
  }

  /** Espera o intervalo e deixa a sala dar a próxima mão. */
  proximaMao(): EstadoDoTruco {
    this.agora = prazoDaMesa(this.estado)!;
    return this.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
  }
}

const tipos = (eventos: readonly Evento[]) => eventos.map((e) => e.tipo);

describe('lerAcao: a forma do que vem da rede', () => {
  it('aceita cada ação bem formada', () => {
    const boas: unknown[] = [
      { tipo: 'sentar', lugar: 0 },
      { tipo: 'pedirLugar', lugar: 3 },
      { tipo: 'mover', jogador: 'j2', lugar: 1 },
      { tipo: 'mover', jogador: 'j2', lugar: null },
      { tipo: 'jogar', indice: 2, coberta: true, seq: 4 },
      { tipo: 'pedir', seq: 0 },
      { tipo: 'responder', resposta: 'aumentar', seq: 1 },
      { tipo: 'decidirOnze', jogar: false, seq: 9 },
      { tipo: 'verMaosEspectadores', ver: false },
    ];
    for (const acao of boas) expect(lerAcao(acao)).toEqual(acao);
    for (const tipo of ['levantar', 'sortearDuplas', 'entrarNaFila', 'sairDaFila', 'comecar', 'cederLugar', 'manterLugar', 'revanche', 'mudarMesa', 'encerrar', 'prazo']) {
      expect(lerAcao({ tipo, lixo: 1 })).toEqual({ tipo });
    }
  });

  it('jogar sem `coberta` é jogar aberta', () => {
    expect(lerAcao({ tipo: 'jogar', indice: 0, seq: 1 })).toEqual({ tipo: 'jogar', indice: 0, coberta: false, seq: 1 });
  });

  it.each([
    [null, 'Ação inválida.'],
    ['sentar', 'Ação inválida.'],
    [{}, 'Ação desconhecida.'],
    [{ tipo: 'roubar' }, 'Ação desconhecida.'],
    [[], 'Ação desconhecida.'],
    [{ tipo: '__proto__' }, 'Ação desconhecida.'],
    [{ tipo: 'toString' }, 'Ação desconhecida.'],
    [{ tipo: 'jogar', indice: Number.NaN, seq: 0 }, 'Carta inválida.'],
    [{ tipo: 'jogar', indice: '1', seq: 0 }, 'Carta inválida.'],
    [{ tipo: 'pedir', seq: '3' }, /seq/],
    [{ tipo: 'sentar' }, 'Lugar inválido.'],
    [{ tipo: 'sentar', lugar: 4 }, 'Lugar inválido.'],
    [{ tipo: 'sentar', lugar: -1 }, 'Lugar inválido.'],
    [{ tipo: 'sentar', lugar: 1.5 }, 'Lugar inválido.'],
    [{ tipo: 'pedirLugar', lugar: '0' }, 'Lugar inválido.'],
    [{ tipo: 'mover', jogador: 2, lugar: 0 }, 'Jogador inválido.'],
    [{ tipo: 'mover', jogador: 'j2' }, 'Lugar inválido.'],
    [{ tipo: 'jogar', indice: 3, seq: 0 }, 'Carta inválida.'],
    [{ tipo: 'jogar', indice: -1, seq: 0 }, 'Carta inválida.'],
    [{ tipo: 'jogar', carta: '7c', seq: 0 }, 'Carta inválida.'],
    [{ tipo: 'jogar', indice: 0, coberta: 'sim', seq: 0 }, 'Ação inválida.'],
    [{ tipo: 'jogar', indice: 0 }, /seq/],
    [{ tipo: 'pedir', seq: -1 }, /seq/],
    [{ tipo: 'pedir', seq: 1.5 }, /seq/],
    [{ tipo: 'responder', resposta: 'talvez', seq: 0 }, 'Resposta inválida.'],
    [{ tipo: 'responder', resposta: 'aceito' }, /seq/],
    [{ tipo: 'decidirOnze', jogar: 'sim', seq: 0 }, 'Ação inválida.'],
    [{ tipo: 'verMaosEspectadores' }, 'Ação inválida.'],
  ])('recusa %j', (entrada, mensagem) => {
    expect(() => lerAcao(entrada)).toThrow(AcaoInvalida);
    expect(() => lerAcao(entrada)).toThrow(mensagem);
  });
});

describe('a sala do Truco', () => {
  it('é uma sala de presença com tolerância de 15 s e um só prazo', () => {
    expect(regrasDoTruco.presencaImporta).toBe(true);
    expect(regrasDoTruco.toleranciaDeSaidaMs).toBe(TOLERANCIA_DE_SAIDA_MS);
    expect(TOLERANCIA_DE_SAIDA_MS).toBe(15_000);
    expect(INTERVALO_ENTRE_MAOS_MS).toBe(3_000);
    // Etapa 10: os arremessos e as carinhas pelo canal efêmero (arremessos.test.ts).
    expect(regrasDoTruco.lerEfemero).toBeTypeOf('function');
    expect(regrasDoTruco.limiteDeEfemeros).toBeDefined();
  });

  it('começa na mesa de arrumar, vazia, com quem assiste vendo as mãos', () => {
    expect(regrasDoTruco.inicial()).toEqual({
      versao: 1,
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
    });
  });

  it('só quem está na sala age; a própria sala só dá as cartas', () => {
    const mesa = new Mesa();
    mesa.recusa('j9', { tipo: 'sentar', lugar: 0 }, 'Entre na sala primeiro.');
    mesa.recusa(AUTOR_DA_SALA, { tipo: 'sentar', lugar: 0 }, 'Entre na sala primeiro.');
    mesa.recusa('j1', { tipo: 'prazo' }, 'Só a sala dá as cartas.');
    mesa.recusa(AUTOR_DA_SALA, { tipo: 'prazo' }, 'Ainda não é hora da próxima mão.');
  });
});

describe('anfitrião: o primeiro da lista presente, com tolerância', () => {
  const lista = (...estados: [boolean, number?][]): Jogador[] =>
    estados.map(([liga, foraDesde], i) => (foraDesde === undefined ? { id: `j${i + 1}`, nome: NOMES[i], conectado: liga } : { id: `j${i + 1}`, nome: NOMES[i], conectado: liga, foraDesde }));

  it('o criador (primeiro da lista) enquanto está ●', () => {
    expect(anfitriao(lista([true], [true]), INICIO)).toBe('j1');
  });

  it('fora há 14 s continua; há 15 s passa para o próximo presente; voltando, o papel volta', () => {
    expect(anfitriao(lista([false, INICIO - 14_999], [true]), INICIO)).toBe('j1');
    expect(anfitriao(lista([false, INICIO - 15_000], [false, INICIO - 20_000], [true]), INICIO)).toBe('j3');
    expect(anfitriao(lista([true], [true], [true]), INICIO)).toBe('j1');
  });

  it('○ sem `foraDesde`, ou sem relógio, já conta como fora', () => {
    expect(anfitriao(lista([false], [true]), INICIO)).toBe('j2');
    expect(anfitriao(lista([false, INICIO], [true]), undefined)).toBe('j2');
  });

  it('ninguém presente: o primeiro da lista; sala vazia: ninguém', () => {
    expect(anfitriao(lista([false], [false]), INICIO)).toBe('j1');
    expect(anfitriao([], INICIO)).toBeNull();
  });

  it('só o anfitrião arruma a mesa; 15 s fora, o próximo passa a poder', () => {
    const mesa = new Mesa(5);
    mesa.sentarTodos();
    mesa.recusa('j2', { tipo: 'sortearDuplas' }, 'Só quem arruma a mesa pode fazer isso.');
    mesa.recusa('j5', { tipo: 'comecar' }, 'Só quem arruma a mesa pode fazer isso.');
    mesa.sair('j1', 14_000);
    mesa.recusa('j2', { tipo: 'mover', jogador: 'j5', lugar: 0 }, 'Só quem arruma a mesa pode fazer isso.');
    mesa.sair('j1', 15_000);
    mesa.agir('j2', { tipo: 'mover', jogador: 'j5', lugar: 0 });
    expect(mesa.estado.lugares).toEqual(['j5', 'j2', 'j3', 'j4']);
    mesa.voltar('j1');
    mesa.recusa('j2', { tipo: 'mover', jogador: 'j1', lugar: 0 }, 'Só quem arruma a mesa pode fazer isso.');
  });
});

describe('mesa de arrumar: sentar, levantar, mover e sortear', () => {
  it('qualquer um senta num lugar vazio; ocupado ou já sentado, não', () => {
    const mesa = new Mesa(5);
    mesa.agir('j5', { tipo: 'sentar', lugar: 2 });
    expect(mesa.estado.lugares).toEqual([null, null, 'j5', null]);
    mesa.recusa('j1', { tipo: 'sentar', lugar: 2 }, 'Esse lugar já tem gente.');
    mesa.recusa('j5', { tipo: 'sentar', lugar: 0 }, 'Você já está na mesa.');
    expect(mesa.estado.seq).toBe(0);
    expect(mesa.estado.eventos).toEqual([]);
  });

  it('quem senta sai da fila', () => {
    const mesa = new Mesa(5);
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j4', { tipo: 'entrarNaFila' });
    mesa.agir('j5', { tipo: 'sentar', lugar: 0 });
    expect(mesa.estado.fila).toEqual(['j4']);
  });

  it('levantar: na mesa e no fim, não na partida; o lugar guarda quem o deixou', () => {
    const mesa = new Mesa();
    mesa.recusa('j1', { tipo: 'levantar' }, 'Você não está na mesa.');
    mesa.agir('j1', { tipo: 'sentar', lugar: 1 });
    mesa.agir('j1', { tipo: 'levantar' });
    expect(mesa.estado.lugares).toEqual([null, null, null, null]);
    expect(mesa.estado.deixaram).toEqual([null, 'j1', null, null]);
    mesa.agir('j2', { tipo: 'sentar', lugar: 1 });
    expect(mesa.estado.deixaram).toEqual([null, null, null, null]);
    mesa.agir('j2', { tipo: 'levantar' });
    mesa.comecar();
    mesa.recusa('j1', { tipo: 'levantar' }, 'Na partida ninguém levanta: as cartas são do lugar.');
  });

  it('mover: o anfitrião troca dois sentados, move para um vazio e manda assistir', () => {
    const mesa = new Mesa(5);
    mesa.agir('j1', { tipo: 'sentar', lugar: 0 });
    mesa.agir('j2', { tipo: 'sentar', lugar: 1 });
    mesa.agir('j1', { tipo: 'mover', jogador: 'j2', lugar: 0 });
    expect(mesa.estado.lugares).toEqual(['j2', 'j1', null, null]);
    mesa.agir('j1', { tipo: 'mover', jogador: 'j1', lugar: 3 });
    expect(mesa.estado.lugares).toEqual(['j2', null, null, 'j1']);
    expect(mesa.estado.deixaram).toEqual([null, 'j1', null, null]);
    mesa.agir('j1', { tipo: 'mover', jogador: 'j2', lugar: null });
    expect(mesa.estado.lugares).toEqual([null, null, null, 'j1']);
    expect(mesa.estado.deixaram).toEqual(['j2', 'j1', null, null]);
  });

  it('mover alguém que assiste para um lugar ocupado: quem estava vai assistir; e sai da fila', () => {
    const mesa = new Mesa(5);
    mesa.sentarTodos();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j1', { tipo: 'mover', jogador: 'j5', lugar: 3 });
    expect(mesa.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j5']);
    expect(mesa.estado.fila).toEqual([]);
    expect(mesa.estado.deixaram).toEqual([null, null, null, null]);
  });

  it('mover recusa quem não está na sala, o mesmo lugar e fora da mesa de arrumar', () => {
    const mesa = new Mesa(5);
    mesa.agir('j2', { tipo: 'sentar', lugar: 1 });
    mesa.recusa('j1', { tipo: 'mover', jogador: 'j9', lugar: 0 }, 'Essa pessoa não está na sala.');
    mesa.recusa('j1', { tipo: 'mover', jogador: 'j2', lugar: 1 }, 'Essa pessoa já está nesse lugar.');
    mesa.recusa('j1', { tipo: 'mover', jogador: 'j5', lugar: null }, 'Essa pessoa já está assistindo.');
    mesa.agir('j2', { tipo: 'levantar' });
    mesa.comecar();
    mesa.recusa('j1', { tipo: 'mover', jogador: 'j5', lugar: 0 }, 'Só dá para mudar os lugares na mesa de arrumar.');
  });

  it('sortear duplas: só com 4 sentados, mantendo as 4 pessoas', () => {
    const mesa = new Mesa();
    mesa.agir('j1', { tipo: 'sentar', lugar: 0 });
    mesa.recusa('j1', { tipo: 'sortearDuplas' }, 'Sortear duplas só com 4 na mesa.');
    for (let i = 2; i <= 4; i++) mesa.agir(`j${i}`, { tipo: 'sentar', lugar: i - 1 });
    const vistas = new Set<string>();
    for (let k = 0; k < 30; k++) {
      mesa.agir('j1', { tipo: 'sortearDuplas' });
      expect([...mesa.estado.lugares].sort()).toEqual(['j1', 'j2', 'j3', 'j4']);
      vistas.add(mesa.estado.lugares.join());
    }
    expect(vistas.size).toBeGreaterThan(3);
    mesa.agir('j1', { tipo: 'comecar' });
    mesa.recusa('j1', { tipo: 'sortearDuplas' }, 'Só dá para sortear as duplas na mesa de arrumar.');
  });
});

describe('fila "de próximo"', () => {
  it('quem assiste entra e sai, em qualquer fase; sentado não entra; duas vezes não', () => {
    const mesa = new Mesa(6);
    mesa.agir('j1', { tipo: 'sentar', lugar: 0 });
    mesa.recusa('j1', { tipo: 'entrarNaFila' }, 'Você já está na mesa.');
    mesa.agir('j6', { tipo: 'entrarNaFila' });
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.recusa('j5', { tipo: 'entrarNaFila' }, 'Você já está de próximo.');
    expect(mesa.estado.fila).toEqual(['j6', 'j5']);
    mesa.agir('j6', { tipo: 'sairDaFila' });
    mesa.recusa('j6', { tipo: 'sairDaFila' }, 'Você não está de próximo.');
    expect(mesa.estado.fila).toEqual(['j5']);
  });

  it('fila, pedirLugar, manterLugar e verMaosEspectadores não exigem nem mudam o seq', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    const seq = mesa.estado.seq;
    const quem = mesa.quemJoga();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j6', { tipo: 'pedirLugar', lugar: 0 });
    mesa.agir('j1', { tipo: 'manterLugar' });
    mesa.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    mesa.agir('j5', { tipo: 'sairDaFila' });
    expect(mesa.estado.seq).toBe(seq);
    // A carta que a pessoa soltou com o seq de antes da fila continua valendo.
    mesa.agir(quem, { tipo: 'jogar', indice: 0, seq });
    expect(mesa.estado.seq).toBe(seq + 1);
  });
});

describe('começar', () => {
  it('com 4 sentados e todos ●: a partida começa, com a mão dada', () => {
    const mesa = new Mesa();
    mesa.comecar();
    const e = mesa.estado;
    expect(e.fase).toBe('partida');
    expect(e.placar).toEqual([0, 0]);
    expect(e.numeroDaMao).toBe(1);
    expect(e.seq).toBe(1);
    expect(e.mao!.fechouEm).toBeNull();
    expect(e.mao!.vez).toBe(e.maoInicial);
    expect(e.mao!.maos.flat().filter(Boolean)).toHaveLength(12);
    expect(e.eventos).toEqual([{ n: 1, seq: 1, em: INICIO, tipo: 'deu' }]);
    mesa.recusa('j1', { tipo: 'comecar' }, 'A partida já começou.');
  });

  it('faltando gente, ou com alguém sentado fora (mesmo há 1 s), não começa', () => {
    const mesa = new Mesa();
    mesa.recusa('j1', { tipo: 'comecar' }, 'Faltam 4 pessoas na mesa.');
    for (let i = 1; i <= 3; i++) mesa.agir(`j${i}`, { tipo: 'sentar', lugar: i - 1 });
    mesa.recusa('j1', { tipo: 'comecar' }, 'Falta 1 pessoa na mesa.');
    mesa.agir('j4', { tipo: 'sentar', lugar: 3 });
    mesa.sair('j4', 1_000);
    mesa.recusa('j1', { tipo: 'comecar' }, 'Esperando todo mundo da mesa estar na sala.');
    mesa.voltar('j4');
    mesa.agir('j1', { tipo: 'comecar' });
  });

  it('o anfitrião pode estar só assistindo', () => {
    const mesa = new Mesa(5);
    for (let i = 2; i <= 5; i++) mesa.agir(`j${i}`, { tipo: 'sentar', lugar: i - 2 });
    mesa.agir('j1', { tipo: 'comecar' });
    expect(mesa.estado.fase).toBe('partida');
  });
});

describe('jogadas: vez, seq e o motor', () => {
  it('só quem está na vez joga; quem assiste não joga; seq velho é recusado', () => {
    const mesa = new Mesa(5);
    mesa.comecar();
    const seq = mesa.estado.seq;
    const quem = mesa.quemJoga();
    const outro = mesa.estado.lugares[(mesa.mao.vez + 1) % 4]!;
    mesa.recusa(outro, { tipo: 'jogar', indice: 0, seq }, 'Não é a sua vez.');
    mesa.recusa('j5', { tipo: 'jogar', indice: 0, seq }, 'Você está assistindo.');
    mesa.recusa(quem, { tipo: 'jogar', indice: 0, seq: seq - 1 }, 'A mesa mudou.');
    mesa.recusa(quem, { tipo: 'jogar', indice: 0, coberta: true, seq }, 'Carta coberta só na 2ª e na 3ª vaza.');
    const carta = mesa.mao.maos[mesa.mao.vez][1];
    mesa.agir(quem, { tipo: 'jogar', indice: 1, seq });
    expect(mesa.estado.seq).toBe(seq + 1);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'jogou', lugar: mesa.estado.lugares.indexOf(quem), carta, coberta: false });
    // O toque duplo chega com o seq de antes: recusado.
    mesa.recusa(mesa.quemJoga(), { tipo: 'jogar', indice: 0, seq }, 'A mesa mudou.');
  });

  it('não há jogada fora da partida', () => {
    const mesa = new Mesa();
    mesa.sentarTodos();
    mesa.recusa('j1', { tipo: 'pedir', seq: 0 }, 'Não há mão em jogo.');
  });

  it('um erro do motor que não é recusa (estado corrompido) continua sendo erro', () => {
    const mesa = new Mesa();
    mesa.comecar();
    mesa.estado = { ...mesa.estado, mao: { ...mesa.mao, valor: 5 } };
    const pedir = () => regrasDoTruco.aplicar(mesa.estado, { tipo: 'pedir', seq: mesa.estado.seq }, { autor: mesa.quemJoga(), jogadores: mesa.jogadores, agora: INICIO, aleatorio: mesa.aleatorio });
    expect(pedir).toThrow('Valor fora da escada: 5.');
    expect(pedir).not.toThrow(AcaoInvalida);
  });

  it('uma vaza inteira: os 4 jogam e sai o evento da vaza; a carta coberta fica guardada no evento', () => {
    const mesa = new Mesa();
    mesa.comecar();
    // vira 7c → manilhas Q. 0: 3o (9) · 1: 2p (8) · 2: 4c · 3: 5c → azul leva a 1ª.
    mesa.montar([['3o', '4o', '5o'], ['2p', '6o', '7o'], ['4c', '6c', 'Kc'], ['5c', 'Jo', 'Ko']], '7c', 0);
    for (let i = 0; i < 4; i++) mesa.jogarQualquer();
    expect(mesa.mao.vazas[0].vencedor).toBe(0);
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['jogou', 'vaza']);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'vaza', vencedor: 0 });
    // 2ª vaza: Ana (que levou) abre e cobre.
    mesa.agir('j1', { tipo: 'jogar', indice: 1, coberta: true, seq: mesa.estado.seq });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'jogou', lugar: 0, carta: '4o', coberta: true });
  });

  it('a mão acaba pelas vazas: placar, fechouEm e o evento do fim', () => {
    const mesa = new Mesa();
    mesa.comecar();
    mesa.agora = INICIO + 5_000;
    mesa.montar([['3o', '3e', '5o'], ['4p', '6o', '7o'], ['4c', '6c', 'Kc'], ['5c', 'Jo', 'Ko']], '7c', 0);
    for (let i = 0; i < 8; i++) mesa.jogarQualquer();
    expect(mesa.mao.fim).toEqual({ vencedor: 0, tentos: 1, motivo: 'vazas' });
    expect(mesa.mao.fechouEm).toBe(INICIO + 5_000);
    expect(mesa.estado.placar).toEqual([1, 0]);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'fimDaMao', vencedor: 0, tentos: 1 });
    expect(tipos(mesa.estado.eventos).slice(-3)).toEqual(['jogou', 'vaza', 'fimDaMao']);
    mesa.recusa('j1', { tipo: 'jogar', indice: 2, seq: mesa.estado.seq }, 'A mão já acabou.');
  });

  it('melou nas três: ninguém marca', () => {
    const mesa = new Mesa();
    mesa.comecar();
    mesa.montar([['4o', '5o', '6o'], ['4e', '5e', '6e'], ['4c', '5c', '6c'], ['4p', '5p', '6p']], 'Ko', 0);
    for (let i = 0; i < 12; i++) mesa.jogarQualquer();
    expect(mesa.mao.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    expect(mesa.estado.placar).toEqual([0, 0]);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'fimDaMao', vencedor: null, tentos: 0 });
  });
});

describe('truco: pedir e responder', () => {
  function comTruco(): { mesa: Mesa; quemPediu: string; desafiados: [string, string] } {
    const mesa = new Mesa(5);
    mesa.comecar();
    const quemPediu = mesa.quemJoga();
    mesa.agir(quemPediu, { tipo: 'pedir', seq: mesa.estado.seq });
    const lugar = mesa.estado.lugares.indexOf(quemPediu);
    const desafiados: [string, string] = [mesa.estado.lugares[(lugar + 1) % 4]!, mesa.estado.lugares[(lugar + 3) % 4]!];
    return { mesa, quemPediu, desafiados };
  }

  it('pedir: evento com o valor; a mão espera a resposta', () => {
    const { mesa, quemPediu } = comTruco();
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'pediu', lugar: mesa.estado.lugares.indexOf(quemPediu), valor: 3 });
    expect(mesa.mao.pedido).toMatchObject({ valor: 3 });
    mesa.recusa(quemPediu, { tipo: 'jogar', indice: 0, seq: mesa.estado.seq }, 'Esperando a resposta do pedido.');
    mesa.recusa(quemPediu, { tipo: 'responder', resposta: 'aceito', seq: mesa.estado.seq }, 'Só a dupla desafiada responde.');
    mesa.recusa('j5', { tipo: 'responder', resposta: 'aceito', seq: mesa.estado.seq }, 'Você está assistindo.');
  });

  it('dois parceiros respondendo juntos: o primeiro vale, o segundo é recusado pelo seq', () => {
    const { mesa, desafiados } = comTruco();
    const seq = mesa.estado.seq;
    mesa.agir(desafiados[0], { tipo: 'responder', resposta: 'aceito', seq });
    mesa.recusa(desafiados[1], { tipo: 'responder', resposta: 'corro', seq }, 'A mesa mudou.');
    expect(mesa.mao.valor).toBe(3);
    expect(mesa.estado.trucosAceitos).toBe(1);
    expect(mesa.estado.eventos.filter((e) => e.tipo === 'respondeu')).toHaveLength(1);
  });

  it('aceito: vale 3, a vez volta para quem pediu e conta um truco aceito', () => {
    const { mesa, quemPediu, desafiados } = comTruco();
    mesa.agir(desafiados[1], { tipo: 'responder', resposta: 'aceito', seq: mesa.estado.seq });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'respondeu', resposta: 'aceito', lugar: mesa.estado.lugares.indexOf(desafiados[1]) });
    expect(mesa.quemJoga()).toBe(quemPediu);
  });

  it('aumentar: sai como um pedido novo (SEIS!) e o truco conta como aceito', () => {
    const { mesa, desafiados } = comTruco();
    mesa.agir(desafiados[0], { tipo: 'responder', resposta: 'aumentar', seq: mesa.estado.seq });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'pediu', valor: 6, lugar: mesa.estado.lugares.indexOf(desafiados[0]) });
    expect(mesa.estado.trucosAceitos).toBe(1);
    expect(mesa.mao.valor).toBe(3);
  });

  it('corro: a mão acaba, quem pediu leva 1', () => {
    const { mesa, quemPediu, desafiados } = comTruco();
    mesa.agir(desafiados[0], { tipo: 'responder', resposta: 'corro', seq: mesa.estado.seq });
    const dupla = mesa.estado.lugares.indexOf(quemPediu) % 2;
    expect(mesa.mao.fim).toEqual({ vencedor: dupla, tentos: 1, motivo: 'correu' });
    expect(mesa.estado.placar[dupla]).toBe(1);
    expect(mesa.estado.trucosAceitos).toBe(0);
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['respondeu', 'fimDaMao']);
    expect(mesa.mao.fechouEm).toBe(INICIO);
  });
});

describe('truco: a escada inteira, correr em cada degrau e a resposta duplicada (etapa 7)', () => {
  /** Quem responde ao pedido aberto: o próximo depois de quem gritou (o de antes é o parceiro dele). */
  const desafiado = (mesa: Mesa, parceiro = false) => mesa.estado.lugares[(mesa.mao.pedido!.quem + (parceiro ? 3 : 1)) % 4]!;

  it('até o DOZE!, alternando as duplas: cada aumento sai como pedido de quem subiu e aceita o degrau de antes', () => {
    const mesa = new Mesa();
    mesa.comecar();
    const pediu = mesa.quemJoga();
    mesa.agir(pediu, { tipo: 'pedir', seq: mesa.estado.seq });
    const duplas: number[] = [mesa.mao.pedido!.dupla];
    for (const [valor, aceitou] of [
      [6, 3],
      [9, 6],
      [12, 9],
    ]) {
      mesa.agir(desafiado(mesa), { tipo: 'responder', resposta: 'aumentar', seq: mesa.estado.seq });
      expect(mesa.mao.pedido!.valor).toBe(valor);
      expect(mesa.mao.valor).toBe(aceitou);
      duplas.push(mesa.mao.pedido!.dupla);
    }
    expect(duplas).toEqual([duplas[0], 1 - duplas[0]!, duplas[0], 1 - duplas[0]!]);
    // No DOZE! não há mais aumentar; aceitando, vale 12 e a vez volta para quem gritou o TRUCO!.
    mesa.recusa(desafiado(mesa), { tipo: 'responder', resposta: 'aumentar', seq: mesa.estado.seq }, 'A mão já vale o máximo.');
    mesa.agir(desafiado(mesa, true), { tipo: 'responder', resposta: 'aceito', seq: mesa.estado.seq });
    expect(mesa.mao.valor).toBe(12);
    expect(mesa.quemJoga()).toBe(pediu);
    expect(mesa.estado.trucosAceitos).toBe(4);
    expect(tipos(mesa.estado.eventos).slice(-5)).toEqual(['pediu', 'pediu', 'pediu', 'pediu', 'respondeu']);
    // Ninguém pede mais nada nesta mão.
    mesa.recusa(pediu, { tipo: 'pedir', seq: mesa.estado.seq });
  });

  it('correr em cada degrau: quem pediu leva o degrau de baixo (1, 3, 6, 9)', () => {
    for (const [subidas, leva] of [
      [0, 1],
      [1, 3],
      [2, 6],
      [3, 9],
    ] as const) {
      const mesa = new Mesa();
      mesa.comecar();
      mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq });
      for (let i = 0; i < subidas; i++) mesa.agir(desafiado(mesa), { tipo: 'responder', resposta: 'aumentar', seq: mesa.estado.seq });
      const quemPediu = mesa.mao.pedido!.dupla;
      mesa.agir(desafiado(mesa), { tipo: 'responder', resposta: 'corro', seq: mesa.estado.seq });
      expect(mesa.mao.fim).toEqual({ vencedor: quemPediu, tentos: leva, motivo: 'correu' });
      expect(mesa.estado.placar[quemPediu]).toBe(leva);
      expect(mesa.estado.trucosAceitos).toBe(subidas);
    }
  });

  it('os dois parceiros respondendo com o mesmo seq, em toda combinação: só a primeira vale, a segunda é "A mesa mudou." sem mudar nada', () => {
    const respostas = ['aceito', 'corro', 'aumentar'] as const;
    for (const primeira of respostas) {
      for (const segunda of respostas) {
        const mesa = new Mesa();
        mesa.comecar();
        mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq });
        const seq = mesa.estado.seq;
        const [um, outro] = [desafiado(mesa), desafiado(mesa, true)];
        mesa.agir(um, { tipo: 'responder', resposta: primeira, seq });
        const eventos = mesa.estado.eventos.length;
        mesa.recusa(outro, { tipo: 'responder', resposta: segunda, seq }, 'A mesa mudou.');
        expect(mesa.estado.eventos).toHaveLength(eventos);
        expect(mesa.estado.seq).toBe(seq + 1);
      }
    }
  });
});

describe('prazo: a próxima mão sozinha', () => {
  it('só depois do intervalo; dá a próxima com o mão girando; idempotente', () => {
    const mesa = new Mesa();
    mesa.comecar();
    const primeiro = mesa.estado.maoInicial;
    expect(prazoDaMesa(mesa.estado)).toBeNull();
    mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq });
    const desafiado = mesa.estado.lugares[(mesa.mao.vez + 1) % 4]!;
    mesa.agora += 1_000;
    mesa.agir(desafiado, { tipo: 'responder', resposta: 'corro', seq: mesa.estado.seq });
    expect(prazoDaMesa(mesa.estado)).toBe(mesa.agora + INTERVALO_ENTRE_MAOS_MS);
    mesa.agora += INTERVALO_ENTRE_MAOS_MS - 1;
    mesa.recusa(AUTOR_DA_SALA, { tipo: 'prazo' }, 'Ainda não é hora da próxima mão.');
    mesa.recusa('j1', { tipo: 'prazo' }, 'Só a sala dá as cartas.');
    const seq = mesa.estado.seq;
    mesa.agora += 1;
    mesa.agir(AUTOR_DA_SALA, { tipo: 'prazo' });
    expect(mesa.estado.numeroDaMao).toBe(2);
    expect(mesa.estado.maoInicial).toBe((primeiro + 1) % 4);
    expect(mesa.mao.vez).toBe((primeiro + 1) % 4);
    expect(mesa.mao.fim).toBeNull();
    expect(mesa.estado.seq).toBe(seq + 1);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'deu', seq: seq + 1 });
    // O alarme atrasado toca de novo: a mão já foi dada, nada muda.
    mesa.recusa(AUTOR_DA_SALA, { tipo: 'prazo' }, 'Ainda não é hora da próxima mão.');
    expect(prazoDaMesa(mesa.estado)).toBeNull();
  });

  it('com 12: o prazo fecha a partida', () => {
    const mesa = new Mesa();
    mesa.comecar();
    mesa.montar([['3o', '3e', '5o'], ['4p', '6o', '7o'], ['4c', '6c', 'Kc'], ['5c', 'Jo', 'Ko']], '7c', 0, [10, 4]);
    mesa.estado = { ...mesa.estado, mao: { ...mesa.mao, valor: 3, podeAumentar: 1 } };
    for (let i = 0; i < 8; i++) mesa.jogarQualquer();
    expect(mesa.estado.placar).toEqual([12, 4]);
    expect(mesa.estado.fase).toBe('partida');
    mesa.proximaMao();
    expect(mesa.estado.fase).toBe('fim');
    expect(mesa.estado.mao).toBeNull();
    expect(mesa.estado.placar).toEqual([12, 4]);
    // Quem jogou fica no evento: o fim mostra os nomes mesmo depois de alguém dar o lugar.
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'fimDaPartida', vencedor: 0, jogaram: mesa.estado.lugares });
    expect(prazoDaMesa(mesa.estado)).toBeNull();
  });

  it('a sala guarda só os últimos 16 eventos, numerados sem pular', () => {
    const mesa = new Mesa();
    mesa.comecar();
    for (let k = 0; k < 6; k++) {
      while (!mesa.mao.fim) mesa.jogarQualquer();
      mesa.proximaMao();
    }
    const eventos = mesa.estado.eventos;
    expect(eventos).toHaveLength(EVENTOS_GUARDADOS);
    expect(eventos.map((e) => e.n)).toEqual(eventos.map((_, i) => eventos[0].n + i));
    expect(eventos[0].n).toBeGreaterThan(1);
  });
});

describe('mão de onze e mão de ferro', () => {
  function chegarA(placar: [number, number]): Mesa {
    const mesa = new Mesa(5);
    mesa.comecar();
    mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq });
    mesa.agir(mesa.estado.lugares[(mesa.mao.vez + 1) % 4]!, { tipo: 'responder', resposta: 'corro', seq: mesa.estado.seq });
    mesa.estado = { ...mesa.estado, placar };
    mesa.proximaMao();
    return mesa;
  }

  it('11 × 8: a dupla com 11 decide; ninguém joga nem pede antes; a outra dupla não decide', () => {
    const mesa = chegarA([11, 8]);
    expect(mesa.mao.especial).toBe('onze');
    expect(mesa.mao.decisaoOnze).toBe(0);
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['deu', 'onze']);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'onze', dupla: 0 });
    const seq = mesa.estado.seq;
    mesa.recusa(mesa.quemJoga(), { tipo: 'jogar', indice: 0, seq }, 'A mão de onze ainda está sendo decidida.');
    mesa.recusa('j2', { tipo: 'decidirOnze', jogar: true, seq }, 'Quem decide é a dupla que tem 11.');
    mesa.recusa('j5', { tipo: 'decidirOnze', jogar: true, seq }, 'Você está assistindo.');
    // A primeira decisão vale pela dupla; a da parceira, com o mesmo seq, é recusada.
    mesa.agir('j3', { tipo: 'decidirOnze', jogar: true, seq });
    mesa.recusa('j1', { tipo: 'decidirOnze', jogar: false, seq }, 'A mesa mudou.');
    expect(mesa.mao.valor).toBe(3);
    expect(mesa.mao.decisaoOnze).toBeNull();
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'decidiu', lugar: 2, jogar: true });
    mesa.recusa(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq }, 'Na mão de onze e na de ferro não se pede.');
  });

  it('correr da mão de onze: os outros levam 1 e a próxima é de onze de novo', () => {
    const mesa = chegarA([9, 11]);
    expect(mesa.mao.decisaoOnze).toBe(1);
    mesa.agir('j4', { tipo: 'decidirOnze', jogar: false, seq: mesa.estado.seq });
    expect(mesa.estado.placar).toEqual([10, 11]);
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['decidiu', 'fimDaMao']);
    mesa.proximaMao();
    expect(mesa.mao.decisaoOnze).toBe(1);
  });

  it('11 × 11: mão de ferro, sem decisão; melou nas três dá de novo, ainda em ferro', () => {
    const mesa = chegarA([11, 11]);
    expect(mesa.mao.especial).toBe('ferro');
    expect(mesa.mao.decisaoOnze).toBeNull();
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['deu', 'ferro']);
    const primeiro = mesa.estado.maoInicial;
    mesa.montar([['4o', '5o', '6o'], ['4e', '5e', '6e'], ['4c', '5c', '6c'], ['4p', '5p', '6p']], 'Ko', primeiro, [11, 11]);
    mesa.recusa(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq }, 'Na mão de onze e na de ferro não se pede.');
    for (let i = 0; i < 12; i++) mesa.jogarQualquer();
    expect(mesa.mao.fim).toEqual({ vencedor: null, tentos: 0, motivo: 'empate' });
    mesa.proximaMao();
    expect(mesa.mao.especial).toBe('ferro');
    expect(mesa.estado.maoInicial).toBe((primeiro + 1) % 4);
  });
});

describe('tolerância de saída e pausa', () => {
  it('sentado ○ há 14 s: a mesa não para, ninguém senta no lugar dele', () => {
    const mesa = new Mesa(5);
    mesa.comecar();
    const lugar = mesa.mao.vez;
    const dono = mesa.quemJoga();
    mesa.sair(dono, 14_000);
    expect(mesa.ver('j5').esperando).toEqual([]);
    mesa.recusa('j5', { tipo: 'sentar', lugar }, 'Só dá para sentar no lugar de quem está fora da sala.');
    mesa.jogarQualquer();
    expect(mesa.estado.lugares[lugar]).toBe(dono);
  });

  it('○ há 15 s: jogar, pedir, responder e decidir são recusados', () => {
    const mesa = new Mesa(5);
    mesa.comecar();
    const vez = mesa.quemJoga();
    const outro = mesa.estado.lugares[(mesa.mao.vez + 2) % 4]!;
    mesa.sair(outro, 15_000);
    expect(mesa.ver('j5').esperando).toEqual([(mesa.mao.vez + 2) % 4]);
    const seq = mesa.estado.seq;
    mesa.recusa(vez, { tipo: 'jogar', indice: 0, seq }, 'A mesa está esperando quem saiu.');
    mesa.recusa(vez, { tipo: 'pedir', seq }, 'A mesa está esperando quem saiu.');
    mesa.recusa(vez, { tipo: 'responder', resposta: 'aceito', seq }, 'A mesa está esperando quem saiu.');
    mesa.recusa(vez, { tipo: 'decidirOnze', jogar: true, seq }, 'A mesa está esperando quem saiu.');
    // Quem volta, a pausa some (nada foi gravado).
    mesa.voltar(outro);
    mesa.jogarQualquer();
  });

  it('○ sem `foraDesde` (a sala não sabe desde quando) já para a mesa', () => {
    const mesa = new Mesa();
    mesa.comecar();
    mesa.jogadores = mesa.jogadores.map((j) => (j.id === 'j2' ? { id: 'j2', nome: 'Caio', conectado: false } : j));
    mesa.recusa(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq }, 'A mesa está esperando quem saiu.');
  });

  it('pausa: sentar no lugar de quem caiu, encerrar e o prazo continuam valendo', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq: mesa.estado.seq });
    mesa.agir(mesa.estado.lugares[(mesa.mao.vez + 1) % 4]!, { tipo: 'responder', resposta: 'corro', seq: mesa.estado.seq });
    mesa.sair('j4', 20_000);
    mesa.proximaMao();
    expect(mesa.estado.numeroDaMao).toBe(2);
    // Com a mesa parada, quem está sentado ainda pode ceder o lugar a quem pediu.
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    mesa.agir('j2', { tipo: 'cederLugar' });
    expect(mesa.estado.lugares).toEqual(['j1', 'j5', 'j3', 'j4']);
    mesa.agir('j6', { tipo: 'sentar', lugar: 3 });
    expect(mesa.ver('j6').esperando).toEqual([]);
    mesa.agir('j1', { tipo: 'encerrar' });
    expect(mesa.estado.fase).toBe('mesa');
  });
});

describe('sentar no lugar de quem caiu', () => {
  it('as cartas são do lugar; evento sentou; o seq sobe; quem sentou sai da fila', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j6', { tipo: 'entrarNaFila' });
    mesa.sair('j4', 15_000);
    const cartas = mesa.mao.maos[3];
    const seq = mesa.estado.seq;
    mesa.agir('j6', { tipo: 'sentar', lugar: 3 });
    expect(mesa.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j6']);
    expect(mesa.mao.maos[3]).toBe(cartas);
    expect(mesa.estado.seq).toBe(seq + 1);
    expect(mesa.estado.fila).toEqual(['j5']);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', lugar: 3, quem: 'j6', saiu: 'j4', seq: seq + 1 });
    // Dois ao mesmo tempo: o primeiro vale; o outro fica sabendo quem sentou ([14]).
    mesa.recusa('j5', { tipo: 'sentar', lugar: 3 }, /^Fabi já sentou\.$/);
    // Quem saiu volta e vira espectadora.
    mesa.voltar('j4');
    expect(mesa.ver('j4').meuLugar).toBeNull();
  });

  it('o pedido de lugar perde o sentido quando o lugar troca de dono ou quem pediu senta', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    mesa.sair('j4', 15_000);
    mesa.agir('j6', { tipo: 'sentar', lugar: 3 });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 1, recusadoEm: null });
    mesa.sair('j2', 15_000);
    mesa.agir('j4', { tipo: 'sentar', lugar: 1 });
    expect(mesa.estado.pedidoDeLugar).toBeNull();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    mesa.sair('j3', 15_000);
    mesa.agir('j5', { tipo: 'sentar', lugar: 2 });
    expect(mesa.estado.pedidoDeLugar).toBeNull();
  });

  it('no fim da partida, o lugar vago é da fila na revanche', () => {
    const mesa = new Mesa(5);
    mesa.comecar();
    mesa.estado = { ...mesa.estado, fase: 'fim', mao: null };
    mesa.agir('j4', { tipo: 'levantar' });
    mesa.recusa('j5', { tipo: 'sentar', lugar: 3 }, 'Na revanche, o lugar vago vai para quem está de próximo.');
  });
});

describe('pedir, ceder e manter o lugar', () => {
  function partidaComEdu(): Mesa {
    const mesa = new Mesa(6);
    mesa.comecar();
    return mesa;
  }

  it('qualquer espectador pede; quem está sentado cede: o pedinte senta, quem cedeu vai assistir', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 3 });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 3, recusadoEm: null });
    mesa.recusa('j6', { tipo: 'pedirLugar', lugar: 2 }, 'Já tem um pedido de lugar esperando resposta.');
    mesa.recusa('j3', { tipo: 'cederLugar' }, 'Ninguém pediu o seu lugar.');
    mesa.recusa('j6', { tipo: 'cederLugar' }, 'Ninguém pediu o seu lugar.');
    const seq = mesa.estado.seq;
    mesa.agir('j4', { tipo: 'cederLugar' });
    expect(mesa.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j5']);
    expect(mesa.estado.fila).toEqual([]);
    expect(mesa.estado.pedidoDeLugar).toBeNull();
    expect(mesa.estado.seq).toBe(seq + 1);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', lugar: 3, quem: 'j5', saiu: 'j4' });
  });

  it('a Duda de verdade, sem a identidade antiga, entra com outro nome, pede o lugar e recebe', () => {
    // j4 ("Duda") foi tomada por quem digitou o nome; a Duda de verdade entrou como j7 "Duda B".
    const mesa = partidaComEdu();
    mesa.jogadores = [...mesa.jogadores, { id: 'j7', nome: 'Duda B', conectado: true }];
    mesa.agir('j7', { tipo: 'pedirLugar', lugar: 3 });
    mesa.agir('j4', { tipo: 'cederLugar' });
    expect(mesa.estado.lugares[3]).toBe('j7');
    expect(mesa.ver('j7').mao!.minhas).toEqual(mesa.mao.maos[3]);
  });

  it('continuar jogando: o pedido fica recusado e quem pediu espera 30 s para pedir de novo', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    mesa.agora += 2_000;
    mesa.agir('j2', { tipo: 'manterLugar' });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 1, recusadoEm: mesa.agora });
    mesa.recusa('j2', { tipo: 'cederLugar' }, 'Ninguém pediu o seu lugar.');
    mesa.recusa('j2', { tipo: 'manterLugar' }, 'Ninguém pediu o seu lugar.');
    mesa.agora += ESPERA_PARA_PEDIR_DE_NOVO_MS - 1;
    mesa.recusa('j5', { tipo: 'pedirLugar', lugar: 1 }, 'Espere um pouco para pedir de novo.');
    // Outra pessoa pode pedir enquanto isso.
    mesa.agir('j6', { tipo: 'pedirLugar', lugar: 0 });
    mesa.agir('j1', { tipo: 'manterLugar' });
    mesa.agora += 1;
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 1, recusadoEm: null });
  });

  it('quem pediu pode trocar o pedido; sentado não pede; fora da partida não há pedido', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 2 });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j5', lugar: 2, recusadoEm: null });
    mesa.recusa('j1', { tipo: 'pedirLugar', lugar: 2 }, 'Você já está na mesa.');
    const naMesa = new Mesa(5);
    naMesa.sentarTodos();
    naMesa.recusa('j5', { tipo: 'pedirLugar', lugar: 0 }, 'Só dá para pedir o lugar com a partida andando.');
    naMesa.recusa('j1', { tipo: 'cederLugar' }, 'Ninguém pediu o seu lugar.');
    naMesa.recusa('j1', { tipo: 'manterLugar' }, 'Ninguém pediu o seu lugar.');
  });

  it('não cede para quem já saiu da sala', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    mesa.sair('j5', 1_000);
    mesa.recusa('j2', { tipo: 'cederLugar' }, 'Quem pediu o lugar não está na sala agora.');
    mesa.agir('j2', { tipo: 'manterLugar' });
  });

  it('o pedido de quem saiu da sala não segura os outros depois da tolerância', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 1 });
    // Edu bloqueou a tela há 14 s: o pedido dele ainda vale.
    mesa.sair('j5', TOLERANCIA_DE_SAIDA_MS - 1);
    mesa.recusa('j6', { tipo: 'pedirLugar', lugar: 2 }, 'Já tem um pedido de lugar esperando resposta.');
    // Fora há 15 s: Fabi pode pedir sem esperar Caio responder ao Edu.
    mesa.sair('j5', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j6', { tipo: 'pedirLugar', lugar: 2 });
    expect(mesa.estado.pedidoDeLugar).toEqual({ quem: 'j6', lugar: 2, recusadoEm: null });
  });

  it('sentar no lugar de quem só está na tolerância: dono continua; no lugar de quem já foi cedido, "X já sentou."', () => {
    const mesa = partidaComEdu();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 3 });
    mesa.agir('j4', { tipo: 'cederLugar' });
    mesa.recusa('j6', { tipo: 'sentar', lugar: 3 }, /^Edu já sentou\.$/);
    mesa.sair('j2', 1_000);
    mesa.recusa('j6', { tipo: 'sentar', lugar: 1 }, 'Só dá para sentar no lugar de quem está fora da sala.');
  });
});

describe('fim da partida: revanche, mudar a mesa e encerrar', () => {
  function noFim(pessoas = 6): Mesa {
    const mesa = new Mesa(pessoas);
    mesa.comecar();
    mesa.estado = { ...mesa.estado, placar: [12, 7], numeroDaMao: 14, trucosAceitos: 3, fase: 'fim', mao: null, seq: 40 };
    return mesa;
  }

  it('revanche com os 4: placar e contagens zerados, o mão sorteado, a mão dada', () => {
    const mesa = noFim();
    mesa.recusa('j2', { tipo: 'revanche' }, 'Só quem arruma a mesa pode fazer isso.');
    mesa.agir('j1', { tipo: 'revanche' });
    const e = mesa.estado;
    expect(e.fase).toBe('partida');
    expect(e.placar).toEqual([0, 0]);
    expect(e.numeroDaMao).toBe(1);
    expect(e.trucosAceitos).toBe(0);
    expect(e.seq).toBe(41);
    expect(e.lugares).toEqual(['j1', 'j2', 'j3', 'j4']);
    expect(e.mao!.vez).toBe(e.maoInicial);
    expect(e.eventos.at(-1)).toMatchObject({ tipo: 'deu', seq: 41 });
    mesa.recusa('j1', { tipo: 'revanche' }, 'A revanche é no fim da partida.');
  });

  it('lugar vazio: o 1º de próximo PRESENTE senta, com o "entrou no lugar de"; quem está fora é pulado', () => {
    const mesa = noFim();
    mesa.agir('j6', { tipo: 'entrarNaFila' });
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j4', { tipo: 'levantar' });
    mesa.sair('j6', 30_000);
    mesa.agir('j1', { tipo: 'revanche' });
    expect(mesa.estado.lugares).toEqual(['j1', 'j2', 'j3', 'j5']);
    expect(mesa.estado.fila).toEqual(['j6']);
    expect(mesa.estado.deixaram).toEqual([null, null, null, null]);
    expect(tipos(mesa.estado.eventos).slice(-2)).toEqual(['sentou', 'deu']);
    expect(mesa.estado.eventos.at(-2)).toMatchObject({ tipo: 'sentou', lugar: 3, quem: 'j5', saiu: 'j4' });
  });

  it('dois lugares vazios e um só presente na fila: falta 1 pessoa', () => {
    const mesa = noFim();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j4', { tipo: 'levantar' });
    mesa.agir('j2', { tipo: 'levantar' });
    mesa.recusa('j1', { tipo: 'revanche' }, 'Falta 1 pessoa na mesa.');
    mesa.recusa('j1', { tipo: 'comecar' }, 'A partida já começou.');
  });

  it('sentado ○ (mesmo há 1 s) nunca é trocado sozinho: a revanche fica recusada', () => {
    const mesa = noFim();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.sair('j3', 1_000);
    mesa.recusa('j1', { tipo: 'revanche' }, 'Esperando todo mundo da mesa estar na sala.');
    mesa.sair('j3', 60_000);
    mesa.recusa('j1', { tipo: 'revanche' }, 'Esperando todo mundo da mesa estar na sala.');
    expect(mesa.estado.lugares[2]).toBe('j3');
  });

  it('mudar a mesa: volta para arrumar, com os lugares e a fila, placar zerado', () => {
    const mesa = noFim();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j1', { tipo: 'mudarMesa' });
    const e = mesa.estado;
    expect(e).toMatchObject({ fase: 'mesa', placar: [0, 0], numeroDaMao: 0, trucosAceitos: 0, mao: null, seq: 41, fila: ['j5'], lugares: ['j1', 'j2', 'j3', 'j4'] });
    mesa.recusa('j1', { tipo: 'mudarMesa' }, 'Mudar a mesa é no fim da partida.');
  });

  it('encerrar: só o anfitrião, só na partida; volta à mesa com placar zerado', () => {
    const mesa = new Mesa(5);
    mesa.comecar();
    mesa.agir('j5', { tipo: 'pedirLugar', lugar: 0 });
    mesa.recusa('j1', { tipo: 'mudarMesa' }, 'Mudar a mesa é no fim da partida.');
    mesa.recusa('j2', { tipo: 'encerrar' }, 'Só quem arruma a mesa pode fazer isso.');
    const seq = mesa.estado.seq;
    mesa.agir('j1', { tipo: 'encerrar' });
    expect(mesa.estado).toMatchObject({ fase: 'mesa', placar: [0, 0], mao: null, pedidoDeLugar: null, seq: seq + 1 });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'encerrada' });
    mesa.recusa('j1', { tipo: 'encerrar' }, 'Não há partida para encerrar.');
  });

  it('no fim, quem jogou pode dar o lugar (levantar)', () => {
    const mesa = noFim();
    mesa.agir('j2', { tipo: 'levantar' });
    expect(mesa.estado.lugares).toEqual(['j1', null, 'j3', 'j4']);
    expect(mesa.estado.deixaram).toEqual([null, 'j2', null, null]);
  });
});

describe('quem assiste vê as mãos', () => {
  it('só o anfitrião troca, em qualquer fase, com evento e sem mexer no seq', () => {
    const mesa = new Mesa(5);
    mesa.recusa('j2', { tipo: 'verMaosEspectadores', ver: false }, 'Só quem arruma a mesa pode fazer isso.');
    mesa.recusa('j1', { tipo: 'verMaosEspectadores', ver: true }, 'Quem assiste já vê as mãos.');
    mesa.agir('j1', { tipo: 'verMaosEspectadores', ver: false });
    expect(mesa.estado.espectadoresVeemMaos).toBe(false);
    mesa.recusa('j1', { tipo: 'verMaosEspectadores', ver: false }, 'Quem assiste já não vê as mãos.');
    mesa.comecar();
    const seq = mesa.estado.seq;
    mesa.agir('j1', { tipo: 'verMaosEspectadores', ver: true });
    expect(mesa.estado.seq).toBe(seq);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'visaoDosEspectadores', ver: true, seq });
  });
});

describe('uma partida inteira roteirizada, do lobby à revanche', () => {
  it('5 pessoas: arrumam, jogam até 12 (com truco), Bia dá o lugar e Edu entra pela fila', () => {
    const mesa = new Mesa(5);
    mesa.aleatorio = mulberry32(2026);
    // Arrumando a mesa: Ana senta, os outros também, Edu fica de próximo.
    mesa.sentarTodos();
    mesa.agir('j5', { tipo: 'entrarNaFila' });
    mesa.agir('j1', { tipo: 'sortearDuplas' });
    mesa.agir('j1', { tipo: 'comecar' });
    let maos = 0;
    let passos = 0;
    while (mesa.estado.fase === 'partida' && passos++ < 5_000) {
      const mao = mesa.mao;
      const seq = mesa.estado.seq;
      if (mao.fim) {
        mesa.proximaMao();
        maos++;
      } else if (mao.decisaoOnze !== null) {
        mesa.agir(mesa.estado.lugares[mao.decisaoOnze]!, { tipo: 'decidirOnze', jogar: true, seq });
      } else if (mao.pedido) {
        mesa.agir(mesa.estado.lugares[(mao.pedido.quem + 1) % 4]!, { tipo: 'responder', resposta: 'aceito', seq });
      } else if (mao.vazas.length === 1 && mao.vazas[0].jogadas.length === 0 && mao.especial === null && mao.valor === 1) {
        // Trucar e aceitar acelera: cada mão vale 3.
        mesa.agir(mesa.quemJoga(), { tipo: 'pedir', seq });
      } else {
        mesa.jogarQualquer();
      }
      mesa.agora += 1_000;
    }
    expect(mesa.estado.fase).toBe('fim');
    expect(Math.max(...mesa.estado.placar)).toBe(12);
    expect(mesa.estado.numeroDaMao).toBe(maos);
    expect(mesa.estado.trucosAceitos).toBeGreaterThan(0);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'fimDaPartida' });
    // No fim: Bia dá o lugar; a revanche senta o Edu no lugar dela.
    const lugarDaBia = mesa.estado.lugares.indexOf('j3');
    mesa.agir('j3', { tipo: 'levantar' });
    mesa.agir('j1', { tipo: 'revanche' });
    expect(mesa.estado.lugares[lugarDaBia]).toBe('j5');
    expect(mesa.estado.eventos.at(-2)).toMatchObject({ tipo: 'sentou', quem: 'j5', saiu: 'j3', lugar: lugarDaBia });
    expect(mesa.estado.fase).toBe('partida');
    expect(mesa.ver('j5').mao!.maos).toBeNull();
    expect(mesa.ver('j3').mao!.maos).not.toBeNull();
  });
});

describe('pureza', () => {
  const FONTES = import.meta.glob<string>(['./regras.ts', './visao.ts', './tipos.ts', './presenca.ts'], { query: '?raw', import: 'default', eager: true });

  it('regras e visão não usam relógio nem sorteio próprios', () => {
    expect(Object.keys(FONTES)).toHaveLength(4);
    for (const [arquivo, texto] of Object.entries(FONTES)) {
      const codigo = texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      expect(codigo, arquivo).not.toMatch(/\bMath\.random\b|\bDate\b|\bperformance\b|\bcrypto\b|\b(window|document|localStorage)\b/);
    }
  });
});

describe('quem sentava antes: "Edu está no seu lugar." e "Olha quem voltou" (etapa 9)', () => {
  it('sentar no lugar de quem caiu guarda quem sentava; a visão mostra só na partida', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    expect(mesa.estado.deixaram).toEqual([null, null, null, null]);
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    expect(mesa.estado.deixaram).toEqual([null, null, null, 'j4']);
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', lugar: 3, quem: 'j5', saiu: 'j4', volta: false });
    // Todos veem quem sentava (não é segredo: o carimbo "Edu entrou no lugar de Duda" saiu em todos).
    for (const id of ['j1', 'j4', 'j5', 'j6']) expect(mesa.ver(id).sentavaAntes).toEqual([null, null, null, 'j4']);
    // A visão não manda `volta` quando é falso.
    expect(mesa.ver('j1').eventos.at(-1)).not.toHaveProperty('volta');
  });

  it('Duda volta, pede e Edu devolve: o evento diz que é a volta; ninguém mais perdeu o lugar (o Edu deu)', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    mesa.voltar('j4');
    mesa.agir('j4', { tipo: 'pedirLugar', lugar: 3 });
    mesa.agir('j5', { tipo: 'cederLugar' });
    expect(mesa.estado.lugares[3]).toBe('j4');
    expect(mesa.estado.deixaram[3]).toBeNull();
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', lugar: 3, quem: 'j4', saiu: 'j5', volta: true });
    expect(mesa.ver('j6').eventos.at(-1)).toMatchObject({ tipo: 'sentou', volta: true });
  });

  it('quem não sentava ali ("Duda B") recebe o lugar sem ser volta', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    mesa.agir('j6', { tipo: 'pedirLugar', lugar: 3 });
    mesa.agir('j5', { tipo: 'cederLugar' });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', quem: 'j6', saiu: 'j5', volta: false });
    // A Duda continua podendo pedir o lugar de volta; o Edu, que deu, não perdeu nada.
    expect(mesa.estado.deixaram[3]).toBe('j4');
  });

  it('a Duda cai, o Edu senta e também cai, a Fabi senta: o lugar continua sendo o que a Duda perdeu', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    mesa.sair('j5', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j6', { tipo: 'sentar', lugar: 3 });
    expect(mesa.estado.deixaram[3]).toBe('j4');
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', quem: 'j6', saiu: 'j5', volta: false });
  });

  it('o Edu também cai: a Duda senta direto no lugar dela, e é volta', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    mesa.voltar('j4');
    mesa.sair('j5', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j4', { tipo: 'sentar', lugar: 3 });
    expect(mesa.estado.eventos.at(-1)).toMatchObject({ tipo: 'sentou', quem: 'j4', saiu: 'j5', volta: true });
    expect(mesa.estado.deixaram[3]).toBeNull();
  });

  it('a revanche zera quem sentava; no fim e na mesa de arrumar a visão não mostra', () => {
    const mesa = new Mesa(6);
    mesa.comecar();
    mesa.sair('j4', TOLERANCIA_DE_SAIDA_MS);
    mesa.agir('j5', { tipo: 'sentar', lugar: 3 });
    mesa.estado = { ...mesa.estado, placar: [12, 3], fase: 'fim', mao: null };
    expect(mesa.ver('j1').sentavaAntes).toEqual([null, null, null, null]);
    mesa.voltar('j4');
    mesa.agir('j1', { tipo: 'revanche' });
    expect(mesa.estado.fase).toBe('partida');
    expect(mesa.estado.deixaram).toEqual([null, null, null, null]);
    expect(mesa.ver('j4').sentavaAntes).toEqual([null, null, null, null]);
  });
});
