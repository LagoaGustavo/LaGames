import { describe, expect, it } from 'vitest';
import { criarPartidaLocal } from '../../core/partida-local';
import { atual, comecar, mover, situacao } from './gesto';
import { mulberry32 } from './motor/aleatorio';
import { codificar, faseDe, type Caminho } from './motor/geometria';
import { criarBusca, terminarBusca } from './motor/gerador';
import {
  DICAS_LEMBRADAS,
  TETO_DO_DESFAZER,
  chaveDaDica,
  degrauVisto,
  faseDoEstado,
  formatarTempo,
  guardarPartida,
  lerSave,
  novaPartida,
  pausarAoAbrir,
  regrasDoConnect,
  resumoDoSave,
  rotuloDaFase,
  solucaoDe,
  tempoDe,
  tirarPartida,
  type AcaoDoConnect,
  type EstadoDoConnect,
  type FasePronta,
  type SaveDoConnect,
} from './regras';

/**
 * Um 5×5 feito à mão:
 *   A A A A A      0  1  2  3  4
 *   B B B B B      5  6  7  8  9
 *   C C C D D     10 11 12 13 14
 *   E E C D D     15 16 17 18 19
 *   E E C C C     20 21 22 23 24
 */
const SOLUCAO: number[][] = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 17, 22, 23, 24],
  [13, 14, 19, 18],
  [15, 16, 21, 20],
];
const FASE: FasePronta = { fase: codificar(5, SOLUCAO), n: 5, nivel: 2, semente: 77, algoritmo: 1 };
const DO_DIA: FasePronta = { ...FASE, data: '2026-12-25' };
const T0 = 1_000_000;

const nova = (agora = T0) => novaPartida(FASE, 'livre', agora);
const sem = (): number[][] => SOLUCAO.map(() => []);
/** O tabuleiro vazio com alguns caminhos. */
function com(...riscados: [cor: number, c: number[]][]): number[][] {
  const caminhos = sem();
  for (const [cor, c] of riscados) caminhos[cor] = c;
  return caminhos;
}

/** Passa pela validação da tela, como a partida de verdade. */
function agir(e: EstadoDoConnect, acao: AcaoDoConnect, agora = T0): EstadoDoConnect {
  return regrasDoConnect.aplicar(e, regrasDoConnect.lerAcao(acao), { autor: 'local', jogadores: [], agora, aleatorio: () => 0 });
}
const riscar = (e: EstadoDoConnect, caminhos: readonly Caminho[], agora = T0) => agir(e, { tipo: 'riscar', caminhos }, agora);
const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/* ------------------------------------------------------------------ Partida nova */

describe('novaPartida', () => {
  it('começa vazia, com o relógio correndo', () => {
    const e = nova();
    expect(e.caminhos).toEqual(sem());
    expect(tempoDe(e, T0 + 5000)).toBe(5000);
    expect(solucaoDe(e)).toEqual(SOLUCAO);
    expect(faseDoEstado(e)).toEqual(faseDe(5, SOLUCAO));
    expect(e).toMatchObject({ origem: 'livre', data: null, fim: null, dicas: 0 });
  });

  it('a do dia tem id pela data; duas livres da mesma semente têm ids diferentes', () => {
    expect(novaPartida(DO_DIA, 'diario', T0)).toMatchObject({ id: 'd:2026-12-25', data: '2026-12-25' });
    expect(nova(T0).id).not.toBe(nova(T0 + 1).id);
  });

  it('recusa fase estragada e dia sem data', () => {
    expect(() => novaPartida({ ...FASE, fase: '5:0L' }, 'livre', T0)).toThrow();
    expect(() => novaPartida({ ...FASE, n: 6 }, 'livre', T0)).toThrow();
    expect(() => novaPartida(FASE, 'diario', T0)).toThrow();
    expect(() => novaPartida({ ...FASE, data: '2026-02-30' }, 'diario', T0)).toThrow();
  });
});

/* ------------------------------------------------------------------ Riscar */

describe('riscar', () => {
  it('aceita caminhos parciais, a partir de qualquer uma das duas peças', () => {
    const caminhos = com([0, [0, 1]], [1, [9, 8, 7]]);
    expect(riscar(nova(), caminhos).caminhos).toEqual(caminhos);
  });

  it('aceita o que o gesto do dedo produz, inclusive cortando outra cor', () => {
    const e = riscar(nova(), com([3, [13, 14, 19]]));
    const g = comecar(faseDe(5, SOLUCAO), e.caminhos, 9)!;
    mover(g, 4.5, 2.5);
    mover(g, 4.5, 3.5);
    const depois = atual(g);
    expect(depois[1]).toEqual([9, 14, 19]);
    expect(riscar(e, depois).caminhos).toEqual(depois);
  });

  it('recusa caminho que não vale', () => {
    const ruins: Record<string, number[][]> = {
      'faltando cor': sem().slice(1),
      'cor a mais': [...sem(), []],
      'não sai de uma peça': com([0, [1, 2]]),
      'sai da peça de outra cor': com([0, [5, 6]]),
      'pula casa': com([0, [0, 2]]),
      'anda na diagonal': com([0, [0, 6]]),
      'vira a borda': com([0, [4, 5]]),
      'repete casa': com([1, [5, 6, 7, 6]]),
      'passa por peça alheia': com([0, [0, 5, 6]]),
      'continua depois da outra peça': com([4, [15, 20, 21]]),
      'cruza outro caminho': com([0, [0, 1, 6]], [1, [5, 6]]),
      'sai do tabuleiro': com([2, [24, 25]]),
    };
    for (const [motivo, caminhos] of Object.entries(ruins)) {
      expect(() => riscar(nova(), caminhos), motivo).toThrow('Esse caminho não dá.');
    }
  });

  it('recusa o que nem é uma lista de caminhos', () => {
    for (const caminhos of [null, 3, 'x', [null], [[0.5]], [['0']], [[-1]], [[81]], Array(11).fill([])]) {
      expect(() => regrasDoConnect.lerAcao({ tipo: 'riscar', caminhos })).toThrow('Caminho inválido.');
    }
  });

  it('só encostar na peça é o mesmo que nada', () => {
    const e = nova();
    expect(riscar(e, com([0, [0]]))).toBe(e);
  });

  it('sem mudança não cria um passo do desfazer', () => {
    const e = riscar(nova(), com([0, [0, 1]]));
    expect(riscar(e, com([0, [0, 1]]))).toBe(e);
  });

  it('guarda só as cores que mudaram, num passo só', () => {
    const e = riscar(nova(), com([0, [0, 1]], [1, [5, 6]]));
    const depois = riscar(e, com([0, [0, 1]], [1, [5, 6, 7]], [4, [15, 16]]));
    expect(depois.desfazer).toHaveLength(2);
    expect(depois.desfazer[1]).toEqual([
      [1, [5, 6], [5, 6, 7]],
      [4, [], [15, 16]],
    ]);
  });

  it('mexer na lista depois de mandar não muda a partida', () => {
    const caminhos = com([0, [0, 1]]);
    const e = riscar(nova(), caminhos);
    caminhos[0].push(2);
    expect(e.caminhos[0]).toEqual([0, 1]);
  });
});

/* ------------------------------------------------------------------ Desfazer, refazer, apagar, recomeçar */

describe('desfazer e refazer', () => {
  it('vão e voltam passo a passo, com todas as cores do gesto', () => {
    const paradas = [com([1, [5, 6, 7, 8]]), com([1, [5, 6]], [0, [0, 1, 2]]), com([0, [0, 1, 2, 3, 4]])];
    const estados = [nova()];
    for (const p of paradas) estados.push(riscar(estados.at(-1)!, p));
    let e = estados.at(-1)!;
    for (let i = 2; i >= 0; i--) {
      e = agir(e, { tipo: 'desfazer' });
      expect(e.caminhos).toEqual(estados[i].caminhos);
    }
    expect(() => agir(e, { tipo: 'desfazer' })).toThrow('Nada para desfazer.');
    for (let i = 1; i <= 3; i++) {
      e = agir(e, { tipo: 'refazer' });
      expect(e.caminhos).toEqual(estados[i].caminhos);
    }
    expect(() => agir(e, { tipo: 'refazer' })).toThrow('Nada para refazer.');
  });

  it('jogada nova esvazia o refazer; gesto sem mudança, não', () => {
    const e = agir(riscar(nova(), com([0, [0, 1]])), { tipo: 'desfazer' });
    expect(riscar(e, sem()).refazer).toHaveLength(1);
    expect(riscar(e, com([1, [5, 6]])).refazer).toHaveLength(0);
  });

  it(`guarda ${TETO_DO_DESFAZER} passos e esquece os mais antigos`, () => {
    let e = nova();
    for (let i = 0; i < TETO_DO_DESFAZER + 3; i++) e = riscar(e, com([0, i % 2 ? [0, 1] : [0, 1, 2]]));
    expect(e.desfazer).toHaveLength(TETO_DO_DESFAZER);
    expect(lerSave(copia(guardarPartida(null, e, T0))).save?.livre).toEqual(e);
    for (let i = 0; i < TETO_DO_DESFAZER; i++) e = agir(e, { tipo: 'desfazer' });
    expect(e.caminhos[0]).toEqual([0, 1, 2]); // os três primeiros passos se foram
    expect(() => agir(e, { tipo: 'desfazer' })).toThrow();
  });
});

describe('apagar e recomeçar', () => {
  it('apaga um caminho e devolve com desfazer', () => {
    const cheio = riscar(nova(), com([0, [0, 1]], [1, [5, 6]]));
    const e = agir(cheio, { tipo: 'apagar', cor: 0 });
    expect(e.caminhos).toEqual(com([1, [5, 6]]));
    expect(agir(e, { tipo: 'desfazer' }).caminhos).toEqual(cheio.caminhos);
    expect(() => agir(e, { tipo: 'apagar', cor: 0 })).toThrow('Nada para apagar.');
    expect(() => agir(e, { tipo: 'apagar', cor: 9 })).toThrow('Nada para apagar.');
  });

  it('recomeçar limpa tudo num passo, sem zerar o tempo nem as dicas', () => {
    let e = riscar(nova(), com([0, [0, 1]], [1, [5, 6]]));
    e = agir(e, { tipo: 'dica', chave: 'a', degrau: 2 });
    const limpo = agir(e, { tipo: 'recomecar' }, T0 + 9000);
    expect(limpo.caminhos).toEqual(sem());
    expect(tempoDe(limpo, T0 + 10_000)).toBe(10_000);
    expect(limpo.dicas).toBe(1);
    expect(agir(limpo, { tipo: 'desfazer' }).caminhos).toEqual(e.caminhos);
    expect(agir(limpo, { tipo: 'recomecar' })).toBe(limpo);
  });
});

/* ------------------------------------------------------------------ Tempo */

describe('o relógio', () => {
  it('pausa e continua sem contar o tempo parado', () => {
    let e = agir(nova(), { tipo: 'pausar' }, T0 + 1000);
    expect(tempoDe(e, T0 + 99_000)).toBe(1000);
    expect(agir(e, { tipo: 'pausar' }, T0 + 5000)).toBe(e);
    e = agir(e, { tipo: 'continuar' }, T0 + 50_000);
    expect(agir(e, { tipo: 'continuar' }, T0 + 51_000)).toBe(e);
    expect(tempoDe(e, T0 + 52_000)).toBe(3000);
  });

  it('mexer no tabuleiro com o relógio parado o liga', () => {
    const parado = agir(riscar(nova(), com([0, [0, 1]])), { tipo: 'pausar' }, T0 + 1000);
    for (const acao of [{ tipo: 'desfazer' }, { tipo: 'apagar', cor: 0 }, { tipo: 'riscar', caminhos: sem() }] as const) {
      expect(tempoDe(agir(parado, acao, T0 + 60_000), T0 + 62_000)).toBe(3000);
    }
  });

  it('relógio do aparelho que voltou não tira tempo', () => {
    const e = agir(nova(), { tipo: 'pausar' }, T0 + 4000);
    const correndo = agir(e, { tipo: 'continuar' }, T0 + 5000);
    expect(tempoDe(correndo, T0 - 100_000)).toBe(4000);
    expect(agir(correndo, { tipo: 'pausar' }, T0 - 100_000).tempo).toEqual({ acumulado: 4000, desde: null });
  });
});

/* ------------------------------------------------------------------ Fim */

describe('o piso pronto', () => {
  const quase = () => riscar(nova(), com([0, SOLUCAO[0]], [1, SOLUCAO[1]], [2, SOLUCAO[2]], [3, SOLUCAO[3]]), T0 + 10_000);

  it('tudo ligado e cheio: acaba e o tempo para', () => {
    const e = riscar(quase(), SOLUCAO, T0 + 30_000);
    expect(e.fim).toEqual({ em: T0 + 30_000, tempo: 30_000 });
    expect(tempoDe(e, T0 + 999_000)).toBe(30_000);
  });

  it('caminhos feitos ao contrário também valem', () => {
    expect(
      riscar(
        nova(),
        SOLUCAO.map((c) => [...c].reverse()),
      ).fim,
    ).not.toBeNull();
  });

  it('tudo ligado com casa vazia não acaba', () => {
    const e = riscar(quase(), com([0, SOLUCAO[0]], [1, SOLUCAO[1]], [2, SOLUCAO[2]], [3, SOLUCAO[3]], [4, [15, 20]]));
    expect(situacao(faseDe(5, SOLUCAO), e.caminhos).sobrou).toBe(true);
    expect(e.fim).toBeNull();
  });

  it('depois do fim nada muda', () => {
    const e = riscar(nova(), SOLUCAO, T0 + 1000);
    const acoes: AcaoDoConnect[] = [
      { tipo: 'riscar', caminhos: sem() },
      { tipo: 'apagar', cor: 0 },
      { tipo: 'desfazer' },
      { tipo: 'refazer' },
      { tipo: 'recomecar' },
      { tipo: 'continuar' },
      { tipo: 'dica', chave: 'x', degrau: 1 },
    ];
    for (const acao of acoes) expect(() => agir(e, acao, T0 + 5000), acao.tipo).toThrow('A partida acabou.');
    expect(agir(e, { tipo: 'pausar' }, T0 + 5000)).toBe(e);
  });
});

/* ------------------------------------------------------------------ Dicas */

describe('dicas', () => {
  const ver = (e: EstadoDoConnect, chave: string, degrau: 1 | 2 | 3) => agir(e, { tipo: 'dica', chave, degrau });

  it('o resto de um trecho já mostrado é a mesma dica; outro trecho, outra cor ou um erro, não', () => {
    const e = { ...nova(), dicasVistas: [{ chave: 'p:1:10.11.12.13', degrau: 3 as const }] };
    expect(chaveDaDica(e, 'p:1:10.11.12.13')).toBe('p:1:10.11.12.13');
    expect(chaveDaDica(e, 'p:1:12.13')).toBe('p:1:10.11.12.13');
    for (const outra of ['p:1:2.13', 'p:1:0.11', 'p:1:12.13.14', 'p:2:12.13', 'p:11:12.13', 'e:1:12.13']) expect(chaveDaDica(e, outra)).toBe(outra);
  });

  it('conta uma por chave, e o degrau só sobe', () => {
    let e = ver(nova(), 'a', 1);
    e = ver(e, 'a', 3);
    e = ver(e, 'a', 2);
    expect(e.dicas).toBe(1);
    expect(degrauVisto(e, 'a')).toBe(3);
    expect(degrauVisto(e, 'b')).toBe(0);
    expect(ver(e, 'b', 1).dicas).toBe(2);
  });

  it(`lembra as ${DICAS_LEMBRADAS} últimas, mas o contador não diminui`, () => {
    let e = nova();
    for (let i = 0; i < DICAS_LEMBRADAS; i++) e = ver(e, `d${i}`, 1);
    e = ver(e, 'd0', 1); // vista de novo: deixa de ser a mais antiga
    e = ver(e, 'nova', 1);
    expect(e.dicasVistas).toHaveLength(DICAS_LEMBRADAS);
    expect(degrauVisto(e, 'd0')).toBe(1);
    expect(degrauVisto(e, 'd1')).toBe(0);
    expect(e.dicas).toBe(DICAS_LEMBRADAS + 1);
    expect(lerSave(copia(guardarPartida(null, e, T0))).save?.livre?.dicas).toBe(DICAS_LEMBRADAS + 1);
  });

  it('recusa chave ou degrau que não existem', () => {
    for (const acao of [{ chave: '', degrau: 1 }, { chave: 3, degrau: 1 }, { chave: 'x'.repeat(500), degrau: 1 }, { chave: 'a', degrau: 4 }, { chave: 'a' }]) {
      expect(() => regrasDoConnect.lerAcao({ tipo: 'dica', ...acao })).toThrow('Dica inválida.');
    }
  });
});

/* ------------------------------------------------------------------ No motor de um aparelho */

describe('em criarPartidaLocal', () => {
  it('joga, salva a cada ação e transforma recusa em aviso', () => {
    const salvos: EstadoDoConnect[] = [];
    const partida = criarPartidaLocal(regrasDoConnect, { retomar: nova(), agora: () => T0, aoMudar: (e) => salvos.push(e) });
    partida.enviar({ tipo: 'riscar', caminhos: com([0, [0, 1]]) });
    partida.enviar({ tipo: 'riscar', caminhos: com([0, [0, 2]]) });
    expect(partida.atual.estado.caminhos[0]).toEqual([0, 1]);
    expect(partida.atual.aviso?.mensagem).toBe('Esse caminho não dá.');
    expect(salvos).toHaveLength(1);
  });

  it('sem partida aberta, e com ação que não existe, só avisa', () => {
    const partida = criarPartidaLocal(regrasDoConnect, { agora: () => T0 });
    for (const acao of [{ tipo: 'desfazer' }, { tipo: 'riscar', caminhos: [] }, { tipo: 'pausar' }]) {
      partida.enviar(acao);
      expect(partida.atual.aviso?.mensagem).toBe('Nenhuma partida aberta.');
    }
    for (const acao of [null, 'desfazer', {}, { tipo: 'voar' }, { tipo: 'apagar', cor: -1 }]) {
      partida.enviar(acao);
      expect(partida.atual.aviso?.mensagem).toMatch(/inválida/);
    }
  });
});

/* ------------------------------------------------------------------ Textos */

it('formata o tempo e os rótulos', () => {
  expect(formatarTempo(187_999)).toBe('3:07');
  expect(formatarTempo(0)).toBe('0:00');
  expect(formatarTempo(3_727_000)).toBe('1:02:07');
  expect(formatarTempo(-5)).toBe('0:00');
  expect(rotuloDaFase(7, 2)).toBe('7×7 · Médio');
});

/* ------------------------------------------------------------------ Save */

describe('o save', () => {
  const livre = () => riscar(nova(), com([0, [0, 1]]));
  const diaria = () => novaPartida(DO_DIA, 'diario', T0);

  it('guarda as duas partidas e só um relógio corre', () => {
    let s = guardarPartida(null, livre(), T0);
    s = guardarPartida(s, diaria(), T0 + 3000);
    expect(s.ativa).toBe('diario');
    expect(s.livre?.tempo).toEqual({ acumulado: 3000, desde: null });
    expect(s.diario?.tempo.desde).toBe(T0);
    expect(resumoDoSave(s)).toBe('Connect · Desafio do dia');

    s = guardarPartida(s, livre(), T0 + 4000);
    expect(s.ativa).toBe('livre');
    expect(s.diario?.tempo.desde).toBeNull();
    expect(resumoDoSave(s)).toBe('Connect · 5×5 · Médio');
  });

  it('tirar uma partida deixa a outra como ativa', () => {
    const s = guardarPartida(guardarPartida(null, livre(), T0), diaria(), T0);
    const resto = tirarPartida(s, 'diario')!;
    expect(resto).toEqual({ v: 1, ativa: 'livre', livre: s.livre });
    expect(tirarPartida(resto, 'livre')).toBeNull();
  });

  it('ao reabrir, o relógio para no instante do último save', () => {
    const s = guardarPartida(null, livre(), T0);
    expect(pausarAoAbrir(s, T0 + 7000).livre?.tempo).toEqual({ acumulado: 7000, desde: null });
    // O instante vem do armazenamento e pode estar estragado: o tempo nunca vira NaN.
    for (const estragado of [NaN, undefined as unknown as number, T0 - 1]) {
      expect(pausarAoAbrir(s, estragado).livre?.tempo).toEqual({ acumulado: 0, desde: null });
    }
  });

  it('lê de volta o que guardou, no meio e no fim', () => {
    let e = riscar(livre(), com([0, [0, 1, 2]], [1, [5, 6]]));
    e = agir(agir(e, { tipo: 'dica', chave: 'p:0:1.2', degrau: 2 }), { tipo: 'desfazer' });
    const s = guardarPartida(guardarPartida(null, riscar(diaria(), SOLUCAO), T0), e, T0);
    expect(lerSave(copia(s))).toEqual({ save: s, descartou: false });
  });

  it('save de outro ALGORITMO continua valendo', () => {
    const s = guardarPartida(null, { ...livre(), algoritmo: 99 }, T0);
    expect(lerSave(copia(s)).save?.livre?.algoritmo).toBe(99);
  });

  it('sem save não é o mesmo que save estragado', () => {
    expect(lerSave(null)).toEqual({ save: null, descartou: false });
    expect(lerSave(undefined)).toEqual({ save: null, descartou: false });
    for (const ruim of [3, 'x', [], {}, { v: 2 }]) expect(lerSave(ruim)).toEqual({ save: null, descartou: true });
  });

  it('descarta só a partida estragada, e a que sobrou vira a ativa', () => {
    const s = copia(guardarPartida(guardarPartida(null, livre(), T0), diaria(), T0));
    const lido = lerSave({ ...s, diario: { ...s.diario, fase: '5:0L' } });
    expect(lido.descartou).toBe(true);
    expect(lido.save).toEqual({ v: 1, ativa: 'livre', livre: s.livre });
  });

  it('descarta cada defeito que quebraria a tela', () => {
    const boa = (() => {
      let e = riscar(livre(), com([0, [0, 1, 2]], [1, [5, 6]]));
      e = agir(e, { tipo: 'dica', chave: 'a', degrau: 1 });
      return agir(e, { tipo: 'desfazer' });
    })();
    const defeitos: Record<string, Partial<Record<keyof EstadoDoConnect, unknown>>> = {
      versão: { v: 2 },
      'id de outra origem': { id: 'd:2026-12-25' },
      'livre com data': { data: '2026-12-25' },
      'tamanho que não é o da fase': { n: 6 },
      nível: { nivel: 5 },
      semente: { semente: -1 },
      algoritmo: { algoritmo: 'um' },
      fase: { fase: 'x' },
      'caminho que pula casa': { caminhos: com([0, [0, 2]]) },
      'cor faltando': { caminhos: sem().slice(1) },
      'caminhos que não são lista': { caminhos: {} },
      'desfazer que não parte do tabuleiro': { desfazer: [[[0, [], [0, 1, 2]]]] },
      'desfazer que leva a um caminho impossível': { desfazer: [[[0, [0, 6], [0, 1]]]] },
      'desfazer com passo vazio': { desfazer: [[]] },
      'desfazer com a mesma cor duas vezes': { desfazer: [[[0, [], [0, 1]], [0, [], [0, 1]]]] },
      'desfazer com cor que a fase não tem': { desfazer: [[[7, [], [0, 1]]]] },
      'desfazer mal formado': { desfazer: [[0, 1, 2]] },
      'refazer que não parte do tabuleiro': { refazer: [[[0, [], [0, 1]]]] },
      'refazer que cruza': { refazer: [[[1, [], [5, 6, 1]]]] },
      tempo: { tempo: { acumulado: -1, desde: null } },
      'tempo sem número': { tempo: { acumulado: null, desde: null } },
      'fim com o piso aberto': { fim: { em: 1, tempo: 1 }, tempo: { acumulado: 1, desde: null } },
      'pronto sem fim': { caminhos: SOLUCAO, desfazer: [], refazer: [] },
      'mais dicas vistas que contadas': { dicas: 0 },
      'dica mal formada': { dicasVistas: [{ chave: 'a', degrau: 9 }] },
    };
    expect(lerSave({ v: 1, ativa: 'livre', livre: copia(boa) }).save?.livre).toEqual(boa);
    for (const [defeito, campos] of Object.entries(defeitos)) {
      expect(lerSave({ v: 1, ativa: 'livre', livre: { ...copia(boa), ...campos } }), defeito).toEqual({ save: null, descartou: true });
    }
    const dia = copia(diaria());
    for (const campos of [{ data: '2026-02-30', id: 'd:2026-02-30' }, { data: '2026-12-24' }, { data: null }]) {
      expect(lerSave({ v: 1, ativa: 'diario', diario: { ...dia, ...campos } }).save).toBeNull();
    }
  });

  it('com qualquer pedaço trocado por lixo, nunca lança, e o que aceita dá para jogar até o fim', () => {
    let boa = riscar(livre(), com([0, [0, 1, 2]], [1, [5, 6]]));
    boa = agir(agir(boa, { tipo: 'dica', chave: 'a', degrau: 1 }), { tipo: 'desfazer' });
    const original = guardarPartida(null, boa, T0);
    const sorteio = mulberry32(5);
    const LIXO = [null, -1, 3, 1.5, 1e9, '', 'x', [], {}, true, [[]], [0, 1]];
    let aceitos = 0;
    let recusados = 0;
    for (let volta = 0; volta < 3000; volta++) {
      const estragado = copia(original) as unknown as Record<string, unknown>;
      // Desce ao acaso pela árvore do save e troca um valor.
      let alvo = estragado;
      for (;;) {
        const chaves = Object.keys(alvo);
        const chave = chaves[Math.floor(sorteio() * chaves.length)];
        const valor = alvo[chave];
        if (typeof valor === 'object' && valor !== null && Object.keys(valor).length && sorteio() < 0.8) {
          alvo = valor as Record<string, unknown>;
          continue;
        }
        alvo[chave] = LIXO[Math.floor(sorteio() * LIXO.length)];
        break;
      }
      const { save } = lerSave(estragado);
      const lida = save?.livre;
      if (!lida) {
        recusados++;
        continue;
      }
      aceitos++;
      let e = lida;
      while (e.desfazer.length) e = agir(e, { tipo: 'desfazer' });
      while (e.refazer.length) e = agir(e, { tipo: 'refazer' });
      expect(Number.isFinite(tempoDe(e, T0))).toBe(true);
      expect(riscar(e, SOLUCAO).fim).not.toBeNull();
    }
    expect(aceitos).toBeGreaterThan(50);
    expect(recusados).toBeGreaterThan(1000);
  });
});

/* ------------------------------------------------------------------ Partidas ao acaso */

it('partidas inteiras com o dedo ao acaso: o save sempre volta igual, e desfazer tudo limpa o piso', { timeout: 60_000 }, () => {
  const sorteio = mulberry32(2026);
  const longo = import.meta.env.CONNECT_LONGO === '1';
  for (let jogo = 0; jogo < (longo ? 300 : 12); jogo++) {
    const n = ([5, 6, 7, 8, 9] as const)[jogo % 5];
    const r = terminarBusca(criarBusca(n, 1, jogo));
    const fase = faseDe(n, r.solucao);
    let e = novaPartida({ fase: codificar(n, r.solucao), n, nivel: r.nivel, semente: jogo, algoritmo: 1 }, 'livre', T0);
    for (let gesto = 0; gesto < 40 && !e.fim; gesto++) {
      const g = comecar(fase, e.caminhos, Math.floor(sorteio() * n * n));
      if (!g) continue;
      for (let k = 0; k < 6; k++) mover(g, sorteio() * n, sorteio() * n);
      e = riscar(e, atual(g));
      if (sorteio() < 0.2 && e.desfazer.length) e = agir(e, { tipo: 'desfazer' });
      const s: SaveDoConnect = guardarPartida(null, e, T0);
      expect(lerSave(copia(s))).toEqual({ save: s, descartou: false });
    }
    expect(e.desfazer.length).toBeGreaterThan(0);
    if (e.fim) continue;
    while (e.desfazer.length) e = agir(e, { tipo: 'desfazer' });
    expect(e.caminhos.every((c) => c.length === 0)).toBe(true);
    expect(riscar(e, r.solucao).fim).not.toBeNull();
  }
});
