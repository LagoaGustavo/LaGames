import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHAVE_DAS_ESTATISTICAS,
  IDS_GUARDADOS,
  bateuRecorde,
  daFase,
  estatisticasVazias,
  gravarEstatisticas,
  interpretarEstatisticas,
  lerEstatisticas,
  registrarFim,
  type Estatisticas,
} from './estatisticas';
import { dataLocal } from './motor/desafio';
import { codificar } from './motor/geometria';
import { novaPartida, type EstadoDoConnect, type FasePronta } from './regras';

const linha = (y: number) => [0, 1, 2, 3, 4].map((x) => y * 5 + x);
const FASE = codificar(5, [0, 1, 2, 3, 4].map(linha));
const OUTRA_FASE = codificar(5, [0, 1, 2, 3, 4].map((y) => linha(y).reverse()));
const PRONTA: FasePronta = { fase: FASE, n: 5, nivel: 1, semente: 1, algoritmo: 1 };

let conta = 0;
/** Uma partida que acabou. */
function fim(tempo: number, { dicas = 0, data, nivel = 1, fase = FASE }: { dicas?: number; data?: string; nivel?: 1 | 2; fase?: string } = {}): EstadoDoConnect {
  const pronta = { ...PRONTA, fase, nivel, data };
  return { ...novaPartida(pronta, data ? 'diario' : 'livre', ++conta), dicas, tempo: { acumulado: tempo, desde: null }, fim: { em: 1, tempo } };
}
const registrar = (est: Estatisticas, ...partidas: EstadoDoConnect[]) => partidas.reduce(registrarFim, est);

afterEach(() => vi.unstubAllGlobals());

describe('por tamanho e nível', () => {
  it('conta prontos e sem dica; o melhor tempo é só sem dica', () => {
    const est = registrar(estatisticasVazias(), fim(50_000), fim(10_000, { dicas: 1 }), fim(40_000), fim(60_000));
    expect(daFase(est, 5, 1)).toMatchObject({ prontos: 4, semDica: 3, melhor: 40_000 });
    expect(daFase(est, 5, 2)).toEqual({ prontos: 0, semDica: 0, melhor: null, recordeDe: null });
  });

  it('a mesma partida nunca conta duas vezes', () => {
    const e = fim(50_000);
    const est = registrarFim(estatisticasVazias(), e);
    expect(registrarFim(est, e)).toBe(est);
  });

  it('partida em andamento não conta', () => {
    const est = estatisticasVazias();
    expect(registrarFim(est, novaPartida(PRONTA, 'livre', 0))).toBe(est);
  });
});

describe('recorde', () => {
  it('só para quem fez o melhor tempo, sem dica', () => {
    const lenta = fim(50_000);
    const rapida = fim(30_000);
    const comDica = fim(10_000, { dicas: 2 });
    let est = registrarFim(estatisticasVazias(), lenta);
    expect(bateuRecorde(est, lenta)).toBe(true);
    est = registrar(est, rapida, comDica);
    expect(bateuRecorde(est, rapida)).toBe(true);
    expect(bateuRecorde(est, lenta)).toBe(false);
    expect(bateuRecorde(est, comDica)).toBe(false);
  });

  it('empate não tira o recorde de quem fez antes', () => {
    const primeira = fim(30_000);
    const segunda = fim(30_000);
    const est = registrar(estatisticasVazias(), primeira, segunda);
    expect(bateuRecorde(est, primeira)).toBe(true);
    expect(bateuRecorde(est, segunda)).toBe(false);
  });

  it('refazer o dia, que repete o id, não comemora o recorde antigo', () => {
    const est = registrarFim(estatisticasVazias(), fim(30_000, { data: '2026-12-25' }));
    const deNovo = fim(90_000, { data: '2026-12-25' });
    expect(bateuRecorde(registrarFim(est, deNovo), deNovo)).toBe(false);
  });
});

describe('os dias', () => {
  it('guarda a própria fase, e o primeiro registro fica', () => {
    const est = registrarFim(estatisticasVazias(), fim(30_000, { data: '2026-12-25', dicas: 2 }));
    expect(est.dias['2026-12-25']).toEqual({ data: '2026-12-25', n: 5, nivel: 1, fase: FASE, tempo: 30_000, dicas: 2 });
    expect(daFase(est, 5, 1).prontos).toBe(1);
    expect(registrarFim(est, fim(1000, { data: '2026-12-25', fase: OUTRA_FASE }))).toBe(est);
  });

  it('o dia feito não conta de novo nem depois de o id sair da lista', () => {
    let est = registrarFim(estatisticasVazias(), fim(30_000, { data: '2026-12-25' }));
    for (let i = 0; i < IDS_GUARDADOS + 5; i++) est = registrarFim(est, fim(40_000));
    expect(est.contadas).toHaveLength(IDS_GUARDADOS);
    expect(registrarFim(est, fim(30_000, { data: '2026-12-25' }))).toBe(est);
  });

  it('cabem anos de desafios', () => {
    const dias: Record<string, unknown> = {};
    for (let i = 0; i < 2000; i++) {
      const data = dataLocal(new Date(2026, 11, 22 + i));
      dias[data] = { data, n: 5, nivel: 1, fase: FASE, tempo: 1000, dicas: 0 };
    }
    const est = interpretarEstatisticas(JSON.stringify({ ...estatisticasVazias(), dias }));
    expect(Object.keys(est.dias)).toHaveLength(2000);
    expect(Object.keys(registrarFim(est, fim(1, { data: '2040-01-01' })).dias)).toHaveLength(2001);
  });
});

describe('guardar', () => {
  const cheia = () => registrar(estatisticasVazias(), fim(50_000), fim(20_000, { nivel: 2 }), fim(30_000, { data: '2026-12-25' }));

  it('grava e lê igual', () => {
    const dados = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => void dados.set(k, v) });
    const est = cheia();
    expect(gravarEstatisticas(est)).toBe(true);
    expect([...dados.keys()]).toEqual([CHAVE_DAS_ESTATISTICAS]);
    expect(lerEstatisticas()).toEqual(est);
  });

  it('armazenamento bloqueado não quebra', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado });
    expect(gravarEstatisticas(cheia())).toBe(false);
    expect(lerEstatisticas()).toEqual(estatisticasVazias());
  });

  it('texto estragado ou de outra versão começa do zero', () => {
    for (const texto of [null, '{', '3', '[]', '{"v":2}', '{"v":1,"fases":3,"dias":[1],"contadas":"x"}']) {
      expect(interpretarEstatisticas(texto)).toEqual(estatisticasVazias());
    }
  });

  it('joga fora só o que está estragado', () => {
    const est = cheia();
    const bom = est.dias['2026-12-25'];
    const texto = JSON.stringify({
      ...est,
      fases: { ...est.fases, '5-1': { prontos: 1, semDica: 4 }, '99-1': { prontos: 1, semDica: 1 } },
      dias: {
        '2026-12-25': bom,
        '2026-02-30': { ...bom, data: '2026-02-30' },
        '2026-12-26': bom,
        '2026-12-27': { ...bom, data: '2026-12-27', fase: '5:0L' },
        '2026-12-28': { ...bom, data: '2026-12-28', n: 7 },
        '2026-12-29': { ...bom, data: '2026-12-29', tempo: null },
        '2026-12-30': null,
      },
      contadas: [...est.contadas, 7],
    });
    expect(interpretarEstatisticas(texto)).toEqual({ ...est, fases: { '5-2': est.fases['5-2'] } });
  });
});
