import { afterEach, describe, expect, it, vi } from 'vitest';
import { hash32, mulberry32 } from './aleatorio';
import { criarBuscaDoDia, dataLocal, nivelDoDia, puzzleDoDia, sementeDoDia } from './diario';
import { terminarBusca, type Resultado } from './gerador';
import { lerGrade } from './geometria';
import { ALGORITMO, NIVEIS } from './niveis';
import { contarSolucoes } from './solucoes';
import type { Nivel } from './tecnicas';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * Nada do relógio nem do acaso: o puzzle do dia vem só da data. Math.random, Date.now,
 * new Date(), performance.now e crypto.getRandomValues passam a lançar erro.
 */
function semRelogioNemAcaso() {
  const proibido = (nome: string) => () => {
    throw new Error(`${nome} no puzzle do dia`);
  };
  vi.spyOn(Math, 'random').mockImplementation(proibido('Math.random'));
  vi.spyOn(Date, 'now').mockImplementation(proibido('Date.now'));
  vi.spyOn(performance, 'now').mockImplementation(proibido('performance.now'));
  vi.spyOn(crypto, 'getRandomValues').mockImplementation(proibido('crypto.getRandomValues'));
  vi.stubGlobal(
    'Date',
    new Proxy(Date, {
      construct: proibido('new Date'),
      apply: proibido('Date()'),
    }),
  );
}

describe('dataLocal', () => {
  it('AAAA-MM-DD com zeros', () => {
    expect(dataLocal(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
    expect(dataLocal(new Date(2026, 11, 17, 9, 30))).toBe('2026-12-17');
  });

  it('às 23h59 ainda é o dia; às 00h01 já é o seguinte (data local, não UTC)', () => {
    expect(dataLocal(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(dataLocal(new Date(2026, 11, 18, 0, 1))).toBe('2026-12-18');
    expect(dataLocal(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(dataLocal(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
    expect(dataLocal(new Date(2028, 1, 29, 23, 59))).toBe('2028-02-29');
  });

  it('o dia inteiro dá a mesma data, e o mesmo nível (sem fuso nem horário de verão no meio)', () => {
    // 4/11/2018: o dia em que o horário de verão começou no Brasil (a meia-noite não existiu).
    for (const [a, m, d, texto] of [
      [2018, 10, 4, '2018-11-04'],
      [2026, 11, 17, '2026-12-17'],
    ] as const) {
      const datas = new Set<string>();
      for (let h = 0; h < 24; h++) for (const min of [1, 30, 59]) datas.add(dataLocal(new Date(a, m, d, h, min)));
      expect([...datas]).toEqual([texto]);
    }
  });
});

describe('sementeDoDia', () => {
  it("hash32('sudoku-diario:' + ALGORITMO + ':' + data)", () => {
    expect(sementeDoDia('2026-12-17')).toBe(hash32(`sudoku-diario:${ALGORITMO}:2026-12-17`));
    expect(sementeDoDia('2026-12-17')).toBe(hash32('sudoku-diario:1:2026-12-17'));
  });

  it('cada dia, uma semente', () => {
    const sementes = new Set<number>();
    for (let d = 1; d <= 31; d++) sementes.add(sementeDoDia(`2027-01-${String(d).padStart(2, '0')}`));
    expect(sementes.size).toBe(31);
  });

  it('recusa data fora do formato', () => {
    for (const ruim of ['2026-1-5', '17/12/2026', '2026-12-17T00:00', '', '2026-12-17 ']) {
      expect(() => sementeDoDia(ruim)).toThrow();
    }
  });
});

describe('nivelDoDia', () => {
  it('é o primeiro sorteio do dia, entre os 5 níveis', () => {
    for (const data of ['2026-12-17', '2027-03-01', '2030-07-15']) {
      const primeiro = mulberry32(sementeDoDia(data))();
      expect(nivelDoDia(data)).toBe(NIVEIS[Math.floor(primeiro * 5)]);
    }
  });

  it('os 5 níveis aparecem com chances parecidas ao longo de um ano', () => {
    const conta: Record<Nivel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 28; d++) conta[nivelDoDia(dataLocal(new Date(2027, m, d, 12)))]++;
    }
    for (const n of NIVEIS) {
      expect(conta[n]).toBeGreaterThan(40);
      expect(conta[n]).toBeLessThan(95);
    }
  });
});

describe('puzzle do dia', () => {
  /** Teste "foto": se quebrar sem o ALGORITMO ter subido, alguém mudou o puzzle do dia sem querer. */
  const FOTO: [string, Nivel, string][] = [
    ['2026-12-17', 2, '..6..57.9.7.....31...1..2......194..6.......8..175......3..6...75.....4.2.45..9..'],
    ['2026-12-18', 4, '.8.12....2....9.8.....5....6.5.4.1....73.62....9.1.3.6....9.....9.7....5....38.2.'],
    ['2026-12-21', 1, '.5..8192..9...3.8.8.75.2...41.857.93....6....68.319.42...1.84.5.7.9...3..2473..6.'],
    ['2026-12-23', 5, '.5...183.9...3......1..5..7.......745.2.8.3.979.......8..3..4......9...2.792...6.'],
    ['2026-12-25', 3, '..5..28..6.4....1...8..395..4..1....1..3.5..8....4..7..827..5...6....7.3..92..6..'],
    ['2027-01-01', 1, '.2.9.3.17...21....31..84.29.39..2.6..42...97..7.1..34.79.36..81....49...56.8.1.9.'],
  ];

  it('foto: as mesmas pistas e o mesmo nível, sem relógio nem Math.random', () => {
    expect(ALGORITMO).toBe(1);
    semRelogioNemAcaso();
    for (const [data, nivel, pistas] of FOTO) {
      expect(nivelDoDia(data)).toBe(nivel);
      const r = puzzleDoDia(data);
      expect(r.nivel).toBe(nivel);
      expect(r.pistas).toBe(pistas);
      expect(contarSolucoes(lerGrade(r.pistas))).toBe(1);
    }
    // A foto cobre os 5 níveis.
    expect(new Set(FOTO.map(([, nivel]) => nivel)).size).toBe(5);
  });

  it('uma tentativa por vez dá o mesmo puzzle', () => {
    semRelogioNemAcaso();
    const busca = criarBuscaDoDia('2026-12-23');
    let tentativas = 0;
    let r: Resultado | null = null;
    while (!r) {
      r = busca.tentar();
      tentativas++;
    }
    expect(r).toEqual(puzzleDoDia('2026-12-23'));
    expect(r.metricas.tentativas).toBe(tentativas);
    expect(terminarBusca(criarBuscaDoDia('2026-12-23'))).toEqual(r);
  });

  it('a troca de Math.random e Date.now funciona (senão a foto não provaria nada)', () => {
    semRelogioNemAcaso();
    expect(() => Math.random()).toThrow();
    expect(() => Date.now()).toThrow();
    expect(() => new Date()).toThrow();
    expect(() => performance.now()).toThrow();
    expect(() => crypto.getRandomValues(new Uint32Array(1))).toThrow();
  });
});
