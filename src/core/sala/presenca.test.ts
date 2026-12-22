import { describe, expect, it } from 'vitest';
import { regrasDoMural } from '../../games/mural/regras';
import { regrasDoPapelito } from '../../games/papelito/regras';
import {
  AUTOR_DA_SALA,
  AcaoInvalida,
  SINAL_VALIDO_MS,
  definirRegras,
  type Contexto,
  type Jogador,
  type RegrasOnline,
} from './contrato';
import {
  agir,
  aplicarPrazo,
  criarRegistro,
  efemeroDe,
  entrar,
  estadoPara,
  foraDesdeAtualizado,
  listaDeJogadores,
  presencaMudou,
  presencaTransmitida,
  proximoAlarme,
  toleranciaDe,
  type PresencaDoAlarme,
  type RegistroDaSala,
} from './motor';

const nenhum = new Set<string>();
const TOLERANCIA = 15_000;

function salaDe(regras: RegrasOnline, ...nomes: string[]): RegistroDaSala {
  let registro = criarRegistro('4821', 'teste', regras, 0);
  nomes.forEach((nome, i) => {
    const r = entrar(registro, { nome, chave: `chave-${nome}` }, nenhum, i);
    if (!r.ok) throw new Error(r.motivo);
    registro = r.registro;
  });
  return registro;
}

/* ---------------------------------------------------------------- Regras de teste */

// Um turno com fim marcado, como o de motor.test.ts: 'comecar' marca o fim, o prazo da sala
// encerra. 'teimoso' recusa o prazo; 'reagenda' empurra o fim 1 s para frente.
type EstadoDoTurno = { fimEm: number | null; modo: 'normal' | 'teimoso' | 'reagenda' };
type AcaoDoTurno = { tipo: 'comecar'; fimEm: number; modo?: EstadoDoTurno['modo'] } | { tipo: 'prazo' };

const regrasDoTurno = definirRegras<EstadoDoTurno, AcaoDoTurno, EstadoDoTurno>({
  inicial: () => ({ fimEm: null, modo: 'normal' }),
  lerAcao(entrada) {
    const e = entrada as { tipo?: unknown; fimEm?: unknown; modo?: unknown } | null;
    if (e?.tipo === 'prazo') return { tipo: 'prazo' };
    if (e?.tipo === 'comecar' && typeof e.fimEm === 'number') return { tipo: 'comecar', fimEm: e.fimEm, modo: e.modo as EstadoDoTurno['modo'] };
    throw new AcaoInvalida('Ação desconhecida.');
  },
  aplicar(estado, acao, ctx) {
    if (acao.tipo === 'comecar') return { fimEm: acao.fimEm, modo: acao.modo ?? 'normal' };
    if (ctx.autor !== AUTOR_DA_SALA || estado.fimEm === null || ctx.agora < estado.fimEm) throw new AcaoInvalida('Ainda não.');
    if (estado.modo === 'teimoso') throw new AcaoInvalida('Não quero.');
    if (estado.modo === 'reagenda') return { ...estado, fimEm: estado.fimEm + 1_000 };
    return { ...estado, fimEm: null };
  },
  visao: (estado) => estado,
  prazo: (estado) => estado.fimEm,
}) as RegrasOnline;

/** As mesmas regras do turno, mas de um jogo em que a presença importa. */
const turnoComPresenca: RegrasOnline = { ...regrasDoTurno, presencaImporta: true, toleranciaDeSaidaMs: TOLERANCIA };

// Regras sem prazo, como o Mural.
const semPrazo = definirRegras<null, never, null>({
  inicial: () => null,
  lerAcao() {
    throw new AcaoInvalida('Sem ações.');
  },
  aplicar: (estado) => estado,
  visao: () => null,
}) as RegrasOnline;

function turnoQueAcabaEm(fimEm: number, modo: EstadoDoTurno['modo'] = 'normal', regras = regrasDoTurno): RegistroDaSala {
  const r = agir(salaDe(regras, 'Ana', 'Bia'), regras, 'j1', { tipo: 'comecar', fimEm, modo }, nenhum, 100, Math.random);
  if (!r.ok) throw new Error(r.mensagem);
  return r.registro;
}

/** Regras que anotam o que recebem em `aplicar`, `visao` e `lerEfemero`. */
function regrasQueAnotam(extra: Partial<RegrasOnline<{ n: number }, { tipo: 'somar' } | { tipo: 'prazo' }, { n: number }>> = {}) {
  const aplicadas: Contexto[] = [];
  const visoes: { para: string; jogadores: readonly Jogador[]; agora: number | undefined }[] = [];
  const efemeros: (readonly Jogador[])[] = [];
  const regras = definirRegras<{ n: number }, { tipo: 'somar' } | { tipo: 'prazo' }, { n: number }>({
    inicial: () => ({ n: 0 }),
    lerAcao(entrada) {
      const tipo = (entrada as { tipo?: unknown } | null)?.tipo;
      if (tipo === 'somar' || tipo === 'prazo') return { tipo };
      throw new AcaoInvalida('Ação desconhecida.');
    },
    aplicar(estado, _acao, ctx) {
      aplicadas.push(ctx);
      return { n: estado.n + 1 };
    },
    visao(estado, para, jogadores, agora) {
      visoes.push({ para, jogadores, agora });
      return estado;
    },
    lerEfemero(entrada, _estado, _autor, jogadores) {
      efemeros.push(jogadores);
      return entrada;
    },
    ...extra,
  });
  return { regras: regras as RegrasOnline, aplicadas, visoes, efemeros };
}

/* ---------------------------------------------------------------- O contrato */

describe('a flag presencaImporta', () => {
  it('o Papelito e o Mural não pedem: para eles a sala segue como antes', () => {
    for (const regras of [regrasDoPapelito as RegrasOnline, regrasDoMural as RegrasOnline]) {
      expect(regras.presencaImporta).toBeUndefined();
      expect(regras.toleranciaDeSaidaMs).toBeUndefined();
    }
  });

  it('toleranciaDe: a das regras, ou 0 quando não definem ou definem algo sem sentido', () => {
    expect(toleranciaDe(turnoComPresenca)).toBe(TOLERANCIA);
    expect(toleranciaDe(regrasDoTurno)).toBe(0);
    for (const lixo of [-1, Number.NaN, Number.POSITIVE_INFINITY, 0]) {
      expect(toleranciaDe({ ...regrasDoTurno, toleranciaDeSaidaMs: lixo })).toBe(0);
    }
  });
});

/* ---------------------------------------------------------------- listaDeJogadores */

describe('listaDeJogadores com foraDesde', () => {
  const registro = salaDe(semPrazo, 'Ana', 'Bia', 'Caio');

  it('sem foraDesde, a lista de sempre (nenhum campo novo, nem para quem está ○)', () => {
    const lista = listaDeJogadores(registro, new Set(['j1']));
    expect(lista).toEqual([
      { id: 'j1', nome: 'Ana', conectado: true },
      { id: 'j2', nome: 'Bia', conectado: false },
      { id: 'j3', nome: 'Caio', conectado: false },
    ]);
    for (const jogador of lista) expect(jogador).not.toHaveProperty('foraDesde');
    expect(listaDeJogadores(registro, new Set(['j1']), {})).toEqual(lista);
  });

  it('com foraDesde, só quem está ○ e tem registro ganha o campo', () => {
    const lista = listaDeJogadores(registro, new Set(['j1']), { j1: 500, j2: 1_000 });
    expect(lista).toEqual([
      { id: 'j1', nome: 'Ana', conectado: true }, // ● de novo: o registro velho não vale
      { id: 'j2', nome: 'Bia', conectado: false, foraDesde: 1_000 },
      { id: 'j3', nome: 'Caio', conectado: false }, // ○ sem registro: sem campo
    ]);
    expect(lista[0]).not.toHaveProperty('foraDesde');
    expect(lista[2]).not.toHaveProperty('foraDesde');
  });
});

/* ---------------------------------------------------------------- agir, aplicarPrazo, efemeroDe, estadoPara */

describe('as regras recebem o foraDesde e o relógio', () => {
  it('agir entrega o foraDesde em ctx.jogadores e o agora na conferência das visões', () => {
    const { regras, aplicadas, visoes } = regrasQueAnotam();
    const registro = salaDe(regras, 'Ana', 'Bia');
    const r = agir(registro, regras, 'j1', { tipo: 'somar' }, new Set(['j1']), 9_000, Math.random, { j2: 4_000 });
    expect(r.ok).toBe(true);
    const esperados = [
      { id: 'j1', nome: 'Ana', conectado: true },
      { id: 'j2', nome: 'Bia', conectado: false, foraDesde: 4_000 },
    ];
    expect(aplicadas).toHaveLength(1);
    expect(aplicadas[0]).toMatchObject({ autor: 'j1', agora: 9_000, jogadores: esperados });
    expect(visoes.map((v) => [v.para, v.agora])).toEqual([
      ['j1', 9_000],
      ['j2', 9_000],
    ]);
    expect(visoes[1].jogadores).toEqual(esperados);
  });

  it('agir sem foraDesde: como antes', () => {
    const { regras, aplicadas } = regrasQueAnotam();
    const registro = salaDe(regras, 'Ana', 'Bia');
    agir(registro, regras, 'j1', { tipo: 'somar' }, new Set(['j1']), 9_000, Math.random);
    expect(aplicadas[0].jogadores).toEqual(listaDeJogadores(registro, new Set(['j1'])));
  });

  it('aplicarPrazo entrega o foraDesde em ctx.jogadores', () => {
    const { regras, aplicadas, visoes } = regrasQueAnotam({ prazo: () => 5_000 });
    const registro = salaDe(regras, 'Ana', 'Bia');
    const r = aplicarPrazo(registro, regras, new Set(['j2']), 6_000, Math.random, { j1: 2_000 });
    expect(r?.ok).toBe(true);
    expect(aplicadas[0]).toMatchObject({
      autor: AUTOR_DA_SALA,
      agora: 6_000,
      jogadores: [
        { id: 'j1', nome: 'Ana', conectado: false, foraDesde: 2_000 },
        { id: 'j2', nome: 'Bia', conectado: true },
      ],
    });
    expect(visoes.every((v) => v.agora === 6_000)).toBe(true);
  });

  it('efemeroDe entrega o foraDesde aos jogadores do lerEfemero', () => {
    const { regras, efemeros } = regrasQueAnotam();
    const registro = salaDe(regras, 'Ana', 'Bia');
    expect(efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, new Set(['j1']), 9_000, [], { j2: 3_000 }).ok).toBe(true);
    expect(efemeros[0]).toEqual([
      { id: 'j1', nome: 'Ana', conectado: true },
      { id: 'j2', nome: 'Bia', conectado: false, foraDesde: 3_000 },
    ]);
  });

  it('estadoPara passa o relógio da sala à visão', () => {
    const { regras, visoes } = regrasQueAnotam();
    const registro = salaDe(regras, 'Ana');
    estadoPara(registro, regras, 'j1', listaDeJogadores(registro, nenhum, { j1: 10 }), 123_456);
    expect(visoes).toEqual([{ para: 'j1', agora: 123_456, jogadores: [{ id: 'j1', nome: 'Ana', conectado: false, foraDesde: 10 }] }]);
  });
});

/* ---------------------------------------------------------------- proximoAlarme */

describe('proximoAlarme sem a flag: igual a hoje, com ou sem presenca', () => {
  const limpeza = 1_800_000;
  // Os casos de motor.test.ts, cada um com o resultado de hoje.
  const casos: { nome: string; registro: () => RegistroDaSala; regras: RegrasOnline; agora: number; tentado?: number; esperado: number }[] = [
    { nome: 'sem prazo marcado', registro: () => salaDe(regrasDoTurno, 'Ana'), regras: regrasDoTurno, agora: 0, esperado: limpeza },
    { nome: 'regras sem prazo (Mural)', registro: () => salaDe(semPrazo, 'Ana'), regras: semPrazo, agora: 0, esperado: limpeza },
    { nome: 'prazo antes da limpeza', registro: () => turnoQueAcabaEm(60_000), regras: regrasDoTurno, agora: 1_000, esperado: 60_000 },
    { nome: 'limpeza antes do prazo', registro: () => turnoQueAcabaEm(limpeza + 5), regras: regrasDoTurno, agora: 1_000, esperado: limpeza },
    { nome: 'prazo vencido toca já', registro: () => turnoQueAcabaEm(5_000), regras: regrasDoTurno, agora: 7_000, esperado: 7_000 },
    { nome: 'prazo tentado fica de fora', registro: () => turnoQueAcabaEm(5_000, 'teimoso'), regras: regrasDoTurno, agora: 7_000, tentado: 5_000, esperado: limpeza },
    { nome: 'prazo novo volta a contar', registro: () => turnoQueAcabaEm(9_000), regras: regrasDoTurno, agora: 7_000, tentado: 5_000, esperado: 9_000 },
    {
      nome: 'prazo reagendado',
      registro: () => {
        const r = aplicarPrazo(turnoQueAcabaEm(5_000, 'reagenda'), regrasDoTurno, nenhum, 5_000, Math.random);
        if (!r?.ok) throw new Error('devia aplicar');
        return r.registro;
      },
      regras: regrasDoTurno,
      agora: 5_000,
      tentado: 5_000,
      esperado: 6_000,
    },
  ];

  // Uma presença que, se contasse, adiantaria o alarme em todos os casos.
  const presencaDe = (agora: number): PresencaDoAlarme => ({
    foraDesde: { j2: agora - 14_000 },
    sinais: [agora - 59_999, agora - 1_000],
    tolerancia: TOLERANCIA,
  });

  for (const caso of casos) {
    it(caso.nome, () => {
      const registro = caso.registro();
      const tentado = caso.tentado ?? null;
      const hoje = proximoAlarme(registro, caso.regras, limpeza, caso.agora, tentado);
      expect(hoje).toBe(caso.esperado);
      expect(proximoAlarme(registro, caso.regras, limpeza, caso.agora, tentado, presencaDe(caso.agora))).toBe(hoje);
    });
  }

  it('com a flag mas sem presenca, também igual a hoje', () => {
    for (const caso of casos) {
      const regras = { ...caso.regras, presencaImporta: true, toleranciaDeSaidaMs: TOLERANCIA };
      const registro = caso.registro();
      expect(proximoAlarme(registro, regras, limpeza, caso.agora, caso.tentado ?? null)).toBe(caso.esperado);
    }
  });
});

describe('proximoAlarme com presencaImporta', () => {
  const limpeza = 1_800_000;
  const agora = 100_000;
  const registro = salaDe(turnoComPresenca, 'Ana', 'Bia', 'Caio');
  const alarme = (presenca: PresencaDoAlarme, reg = registro, tentado: number | null = null) =>
    proximoAlarme(reg, turnoComPresenca, limpeza, agora, tentado, presenca);

  it('toca no fim da tolerância de quem está ○ (foraDesde + tolerância)', () => {
    expect(alarme({ foraDesde: { j2: 95_000 }, sinais: [], tolerancia: TOLERANCIA })).toBe(110_000);
  });

  it('toca no vencimento do sinal das conexões vivas (sinal + 60 s)', () => {
    expect(alarme({ foraDesde: {}, sinais: [90_000], tolerancia: TOLERANCIA })).toBe(90_000 + SINAL_VALIDO_MS);
  });

  it('o menor de todos: sinais, tolerâncias, prazo e limpeza', () => {
    const presenca = { foraDesde: { j2: 95_000, j3: 99_000 }, sinais: [70_000, 45_000], tolerancia: TOLERANCIA };
    expect(alarme(presenca)).toBe(105_000); // o sinal de 45 s vence antes da tolerância da Bia (110 s)
    expect(alarme(presenca, turnoQueAcabaEm(101_000, 'normal', turnoComPresenca))).toBe(101_000); // o prazo vem antes
    expect(proximoAlarme(registro, turnoComPresenca, 102_000, agora, null, presenca)).toBe(102_000); // a limpeza vem antes
  });

  it('o que já passou não conta (já foi conferido), senão o alarme tocaria sem parar', () => {
    expect(alarme({ foraDesde: { j2: 80_000 }, sinais: [], tolerancia: TOLERANCIA })).toBe(limpeza); // venceu em 95 s
    expect(alarme({ foraDesde: { j2: 85_000 }, sinais: [], tolerancia: TOLERANCIA })).toBe(limpeza); // vence agora
    expect(alarme({ foraDesde: {}, sinais: [40_000], tolerancia: TOLERANCIA })).toBe(limpeza); // vence agora
  });

  it('o prazo tentado continua de fora, e a presença continua valendo', () => {
    const teimoso = turnoQueAcabaEm(90_000, 'teimoso', turnoComPresenca);
    expect(alarme({ foraDesde: {}, sinais: [], tolerancia: TOLERANCIA }, teimoso, 90_000)).toBe(limpeza);
    expect(alarme({ foraDesde: { j2: 95_000 }, sinais: [], tolerancia: TOLERANCIA }, teimoso, 90_000)).toBe(110_000);
  });

  it('com tolerância 0, quem sai já está fora na hora: só os sinais armam', () => {
    expect(alarme({ foraDesde: { j2: agora }, sinais: [], tolerancia: 0 })).toBe(limpeza);
  });

  it('ninguém conectado e ninguém na tolerância: só a limpeza (a sala dorme)', () => {
    expect(alarme({ foraDesde: { j1: 1_000, j2: 2_000, j3: 3_000 }, sinais: [], tolerancia: TOLERANCIA })).toBe(limpeza);
  });
});

/* ---------------------------------------------------------------- foraDesdeAtualizado */

describe('foraDesdeAtualizado', () => {
  const registro = salaDe(turnoComPresenca, 'Ana', 'Bia', 'Caio');
  const agora = 200_000;

  it('conexão fechada (nenhuma aberta): fora desde agora', () => {
    expect(foraDesdeAtualizado(registro, {}, { j1: agora - 1_000, j3: agora - 2_000 }, agora)).toEqual({ j2: agora });
  });

  it('conexão vencida (sem sinal há 60 s): fora desde o último sinal, não desde agora', () => {
    expect(foraDesdeAtualizado(registro, {}, { j1: agora - 1_000, j2: agora - 70_000, j3: agora }, agora)).toEqual({ j2: agora - 70_000 });
    // No limite: 60 s exatos já não contam como sinal (a mesma conta de `conectados()`).
    expect(foraDesdeAtualizado(registro, {}, { j1: agora, j2: agora - SINAL_VALIDO_MS, j3: agora - SINAL_VALIDO_MS + 1 }, agora)).toEqual({
      j2: agora - SINAL_VALIDO_MS,
    });
  });

  it('quem já estava fora fica com a hora de antes (a primeira em que saiu)', () => {
    expect(foraDesdeAtualizado(registro, { j2: 150_000 }, { j1: agora, j2: agora - 61_000, j3: agora }, agora)).toEqual({ j2: 150_000 });
    expect(foraDesdeAtualizado(registro, { j2: 150_000 }, { j1: agora, j3: agora }, agora)).toEqual({ j2: 150_000 });
  });

  it('quem voltou (conexão viva) sai da lista', () => {
    expect(foraDesdeAtualizado(registro, { j2: 150_000, j3: 160_000 }, { j1: agora, j2: agora, j3: agora - 59_999 }, agora)).toEqual({});
  });

  it('quem não é jogador da sala sai da lista', () => {
    expect(foraDesdeAtualizado(registro, { j9: 1_000 }, { j1: agora, j2: agora, j3: agora }, agora)).toEqual({});
  });

  it('não mexe no que recebeu', () => {
    const gravado = { j2: 150_000 };
    const sinais = { j1: agora, j2: agora };
    foraDesdeAtualizado(registro, gravado, sinais, agora);
    expect(gravado).toEqual({ j2: 150_000 });
    expect(sinais).toEqual({ j1: agora, j2: agora });
  });
});

/* ---------------------------------------------------------------- presencaMudou */

describe('presencaMudou', () => {
  const anterior = presencaTransmitida(new Set(['j1', 'j2']), { j3: 0 }, 20_000, TOLERANCIA); // Caio fora há 20 s

  it('a presença transmitida: ● em ordem e quem passou da tolerância', () => {
    expect(anterior).toEqual({ conectados: ['j1', 'j2'], fora: ['j3'] });
    expect(presencaTransmitida(new Set(['j2', 'j1']), { j3: 10_000 }, 20_000, TOLERANCIA)).toEqual({ conectados: ['j1', 'j2'], fora: [] });
  });

  it('nada mudou: não transmite', () => {
    expect(presencaMudou(anterior, new Set(['j2', 'j1']), { j3: 0 }, 50_000, TOLERANCIA)).toBe(false);
  });

  it('alguém entrou', () => {
    expect(presencaMudou(anterior, new Set(['j1', 'j2', 'j3']), {}, 50_000, TOLERANCIA)).toBe(true);
  });

  it('alguém saiu (ainda na tolerância)', () => {
    expect(presencaMudou(anterior, new Set(['j1']), { j2: 50_000, j3: 0 }, 50_000, TOLERANCIA)).toBe(true);
  });

  it('a tolerância venceu: transmite de novo, nem um ms antes', () => {
    const saiu = presencaTransmitida(new Set(['j1']), { j2: 50_000, j3: 0 }, 50_000, TOLERANCIA);
    expect(saiu).toEqual({ conectados: ['j1'], fora: ['j3'] });
    expect(presencaMudou(saiu, new Set(['j1']), { j2: 50_000, j3: 0 }, 64_999, TOLERANCIA)).toBe(false);
    expect(presencaMudou(saiu, new Set(['j1']), { j2: 50_000, j3: 0 }, 65_000, TOLERANCIA)).toBe(true);
  });

  it('um registro velho de quem está ● não conta como fora', () => {
    expect(presencaTransmitida(new Set(['j1']), { j1: 0 }, 99_000, TOLERANCIA)).toEqual({ conectados: ['j1'], fora: [] });
  });

  it('sem transmissão guardada: muda se há alguém ● ou fora', () => {
    expect(presencaMudou(undefined, nenhum, {}, 0, TOLERANCIA)).toBe(false);
    expect(presencaMudou(undefined, new Set(['j1']), {}, 0, TOLERANCIA)).toBe(true);
    expect(presencaMudou(undefined, nenhum, { j1: 0 }, TOLERANCIA, TOLERANCIA)).toBe(true);
    expect(presencaMudou(undefined, nenhum, { j1: 0 }, TOLERANCIA - 1, TOLERANCIA)).toBe(false);
  });
});

/* ---------------------------------------------------------------- Os casos que pedem a conferência */

describe('a conferência de presença, passo a passo (como a sala faz)', () => {
  const registro = salaDe(turnoComPresenca, 'Ana', 'Bia');
  const limpeza = 10_000_000;

  it('um ping há 61 s, com tolerância de 15 s, já conta como tolerância vencida', () => {
    const agora = 500_000;
    const sinais = { j1: agora - 1_000, j2: agora - 61_000 }; // o celular da Bia sumiu sem avisar
    const foraDesde = foraDesdeAtualizado(registro, {}, sinais, agora);
    expect(foraDesde).toEqual({ j2: agora - 61_000 });

    const conectados = new Set(['j1']);
    // As regras veem a Bia ○ há 61 s: além dos 15 s, a mesa para agora (60 s), não daqui a 15 s.
    const bia = listaDeJogadores(registro, conectados, foraDesde)[1];
    expect(bia).toEqual({ id: 'j2', nome: 'Bia', conectado: false, foraDesde: agora - 61_000 });
    expect(agora - bia.foraDesde! >= TOLERANCIA).toBe(true);
    expect(presencaTransmitida(conectados, foraDesde, agora, TOLERANCIA)).toEqual({ conectados: ['j1'], fora: ['j2'] });
    // Na transmissão anterior ela ainda estava ●: o alarme transmite.
    expect(presencaMudou({ conectados: ['j1', 'j2'], fora: [] }, conectados, foraDesde, agora, TOLERANCIA)).toBe(true);
    // E não arma um alarme para a tolerância dela (já passou): só o sinal da Ana.
    expect(proximoAlarme(registro, turnoComPresenca, limpeza, agora, null, { foraDesde, sinais: [agora - 1_000], tolerancia: TOLERANCIA })).toBe(
      agora - 1_000 + SINAL_VALIDO_MS,
    );
  });

  it('quem fecha o app: ○ na hora, fora 15 s depois, e o alarme toca exatamente aí', () => {
    // 1. A Bia fecha o app em 1.000: a sala grava, transmite e arma o alarme.
    let agora = 1_000;
    let foraDesde = foraDesdeAtualizado(registro, {}, { j1: 900 }, agora);
    expect(foraDesde).toEqual({ j2: 1_000 });
    let transmitida = presencaTransmitida(new Set(['j1']), foraDesde, agora, TOLERANCIA);
    expect(transmitida).toEqual({ conectados: ['j1'], fora: [] }); // ainda na tolerância: a mesa não para
    const quando = proximoAlarme(registro, turnoComPresenca, limpeza, agora, null, { foraDesde, sinais: [900], tolerancia: TOLERANCIA });
    expect(quando).toBe(16_000);

    // 2. O alarme toca em 16.000: a tolerância venceu, a sala transmite de novo.
    agora = quando;
    foraDesde = foraDesdeAtualizado(registro, foraDesde, { j1: 15_900 }, agora); // a Ana pingou
    expect(foraDesde).toEqual({ j2: 1_000 });
    expect(presencaMudou(transmitida, new Set(['j1']), foraDesde, agora, TOLERANCIA)).toBe(true);
    transmitida = presencaTransmitida(new Set(['j1']), foraDesde, agora, TOLERANCIA);
    expect(transmitida).toEqual({ conectados: ['j1'], fora: ['j2'] });
    // Depois, só o sinal da Ana arma o alarme.
    expect(proximoAlarme(registro, turnoComPresenca, limpeza, agora, null, { foraDesde, sinais: [15_900], tolerancia: TOLERANCIA })).toBe(
      15_900 + SINAL_VALIDO_MS,
    );

    // 3. A Bia volta: sai do foraDesde e a presença muda de novo.
    agora = 30_000;
    const voltou = foraDesdeAtualizado(registro, foraDesde, { j1: 25_000, j2: agora }, agora);
    expect(voltou).toEqual({});
    expect(presencaMudou(transmitida, new Set(['j1', 'j2']), voltou, agora, TOLERANCIA)).toBe(true);
  });

  it('quem volta antes da tolerância: a presença transmitida nunca mostrou "fora"', () => {
    const foraDesde = foraDesdeAtualizado(registro, {}, { j1: 1_000 }, 1_000);
    expect(presencaTransmitida(new Set(['j1']), foraDesde, 1_000, TOLERANCIA).fora).toEqual([]);
    expect(presencaTransmitida(new Set(['j1']), foraDesde, 15_999, TOLERANCIA).fora).toEqual([]);
    expect(foraDesdeAtualizado(registro, foraDesde, { j1: 1_000, j2: 10_000 }, 10_000)).toEqual({});
  });
});
