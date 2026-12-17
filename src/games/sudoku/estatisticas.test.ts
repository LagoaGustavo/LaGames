import { describe, expect, it } from 'vitest';
import {
  DIAS_GUARDADOS,
  IDS_GUARDADOS,
  diasFeitos,
  ehRecordeNovo,
  herdarAjudasDoDia,
  estatisticasVazias,
  interpretarEstatisticas,
  mediaDoNivel,
  registrarFim,
  registroDoDia,
  semanaDoDia,
  textoDoRecorde,
  totais,
  type Estatisticas,
} from './estatisticas';
import { gerarPuzzle } from './motor/gerador';
import type { Nivel } from './motor/tecnicas';
import { novaPartida, type Ajudas, type EstadoDoSudoku } from './regras';

const FACIL = gerarPuzzle(1, 2026);
const SEM: Ajudas = { dicas: 0, preencheu: false, errosNaHora: false, verificou: 0 };

let conta = 0;
/** Uma partida que acabou: só os campos que as estatísticas leem importam. */
function fim(
  tipo: 'resolvida' | 'desistiu',
  tempo: number,
  extra: { ajudas?: Partial<Ajudas>; nivel?: Nivel; data?: string; id?: string; viuSolucao?: true } = {},
): EstadoDoSudoku {
  const base = extra.data
    ? novaPartida({ ...FACIL, semente: 1, origem: 'diario', data: extra.data, agora: 0 })
    : novaPartida({ ...FACIL, semente: 1, origem: 'livre', agora: ++conta });
  return {
    ...base,
    id: extra.id ?? base.id,
    nivel: extra.nivel ?? 1,
    ajudas: { ...SEM, ...extra.ajudas },
    caixas: [4, 0, 8],
    fim: { tipo, em: 1, tempo, ...(extra.viuSolucao ? { viuSolucao: true } : {}) },
  };
}

const registrar = (est: Estatisticas, ...estados: EstadoDoSudoku[]) => estados.reduce(registrarFim, est);

describe('estatísticas por nível', () => {
  it('conta resolvidas, sem ajudas, média de todas e o melhor só sem ajudas', () => {
    const est = registrar(estatisticasVazias(), fim('resolvida', 300_000), fim('resolvida', 200_000, { ajudas: { dicas: 2 } }), fim('resolvida', 400_000));
    const n = est.niveis[1];
    expect(n).toMatchObject({ resolvidas: 3, semAjudas: 2, somaDoTempo: 900_000, melhor: 300_000 });
    expect(mediaDoNivel(n)).toBe(300_000);
    expect(mediaDoNivel(est.niveis[2])).toBeNull();
    expect(totais(est)).toEqual({ resolvidas: 3, semAjudas: 2 });
  });

  it('cada ajuda tira do recorde: dica, verificar, preencher e "Na hora"', () => {
    for (const ajudas of [{ dicas: 1 }, { verificou: 1 }, { preencheu: true }, { errosNaHora: true }]) {
      const est = registrar(estatisticasVazias(), fim('resolvida', 100_000, { ajudas }));
      expect(est.niveis[1]).toMatchObject({ resolvidas: 1, semAjudas: 0, melhor: null });
    }
  });

  it('registro idempotente pelo id: a mesma vitória nunca conta duas vezes', () => {
    const v = fim('resolvida', 300_000);
    const uma = registrarFim(estatisticasVazias(), v);
    expect(registrarFim(uma, v)).toBe(uma);
    expect(registrarFim(uma, { ...v, fim: { ...v.fim!, tempo: 1 } }).niveis[1].resolvidas).toBe(1);
  });

  it('desistência e partida sem fim não entram nas contas por nível', () => {
    const vazia = estatisticasVazias();
    expect(registrarFim(vazia, fim('desistiu', 50_000))).toBe(vazia);
    expect(registrarFim(vazia, { ...fim('resolvida', 1), fim: null })).toBe(vazia);
  });

  it('desistiu e depois resolveu (Tentar de novo): conta a vitória', () => {
    const d = fim('desistiu', 50_000);
    const est = registrar(estatisticasVazias(), d, { ...d, fim: { tipo: 'resolvida', em: 2, tempo: 90_000 } });
    expect(est.niveis[1]).toMatchObject({ resolvidas: 1, melhor: 90_000 });
  });

  it('a lista de ids lembra só as mais recentes', () => {
    let est = estatisticasVazias();
    for (let k = 0; k < IDS_GUARDADOS + 5; k++) est = registrarFim(est, fim('resolvida', 1000 + k, { id: `l:${k}:0` }));
    expect(est.contadas).toHaveLength(IDS_GUARDADOS);
    expect(est.contadas.at(-1)).toBe(`l:${IDS_GUARDADOS + 4}:0`);
  });
});

describe('a linha do recorde ([14])', () => {
  it('primeiro do nível, recorde novo, melhor anterior e com ajudas', () => {
    const a = fim('resolvida', 300_000, { nivel: 3 });
    let est = registrarFim(estatisticasVazias(), a);
    expect(textoDoRecorde(est, a)).toBe('Primeiro Difícil resolvido!');
    expect(ehRecordeNovo(est, a)).toBe(true);

    const b = fim('resolvida', 250_000, { nivel: 3 });
    est = registrarFim(est, b);
    expect(textoDoRecorde(est, b)).toBe('Melhor tempo no Difícil!');

    const c = fim('resolvida', 400_000, { nivel: 3 });
    est = registrarFim(est, c);
    expect(textoDoRecorde(est, c)).toBe('Seu melhor: 04:10');
    expect(ehRecordeNovo(est, c)).toBe(false);

    // Com ajudas e mais rápida: não comemora.
    const d = fim('resolvida', 10_000, { nivel: 3, ajudas: { dicas: 1 } });
    est = registrarFim(est, d);
    expect(textoDoRecorde(est, d)).toBe('Seu melhor (sem ajudas): 04:10');
    expect(est.niveis[3].melhor).toBe(250_000);
  });

  it('antes de registrar, desistência ou nível sem recorde: nada (ou só o "primeiro")', () => {
    const a = fim('resolvida', 300_000);
    expect(textoDoRecorde(estatisticasVazias(), a)).toBeNull();
    const d = fim('desistiu', 1);
    expect(textoDoRecorde(registrarFim(estatisticasVazias(), d), d)).toBeNull();
    const ajudada = fim('resolvida', 1, { ajudas: { preencheu: true } });
    const segunda = fim('resolvida', 2, { ajudas: { preencheu: true } });
    const est = registrar(estatisticasVazias(), ajudada, segunda);
    expect(textoDoRecorde(est, ajudada)).toBeNull();
    expect(textoDoRecorde(registrarFim(estatisticasVazias(), ajudada), ajudada)).toBe('Primeiro Fácil resolvido!');
  });
});

describe('puzzle do dia', () => {
  it('guarda o desfecho: feito é para sempre; outra vez pode virar feito', () => {
    const outra = fim('desistiu', 60_000, { data: '2026-12-17' });
    let est = registrarFim(estatisticasVazias(), outra);
    expect(registroDoDia(est, '2026-12-17')).toMatchObject({ desfecho: 'outraVez', viuSolucao: false });
    const viu = { ...outra, fim: { ...outra.fim!, viuSolucao: true as const } };
    est = registrarFim(est, viu);
    expect(registroDoDia(est, '2026-12-17')?.viuSolucao).toBe(true);
    expect(registrarFim(est, viu)).toBe(est);

    const feito = fim('resolvida', 500_000, { data: '2026-12-18', ajudas: { dicas: 2 } });
    est = registrarFim(est, feito);
    expect(registroDoDia(est, '2026-12-18')).toMatchObject({ desfecho: 'feito', tempo: 500_000, ajudas: ['2 dicas'], nivel: 1 });
    expect(registroDoDia(est, '2026-12-18')?.caixas).toHaveLength(9);
    // O mesmo dia, desistido depois de feito (outra aba): não muda.
    expect(registrarFim(est, fim('desistiu', 1, { data: '2026-12-18' })).dias).toBe(est.dias);
    expect(diasFeitos(est)).toBe(1);
    expect(est.niveis[1].resolvidas).toBe(1);
  });

  it('"Tentar de novo" pelo cartão herda as ajudas da tentativa anterior (sem recorde indevido)', () => {
    const data = '2026-12-17';
    let est = registrarFim(estatisticasVazias(), fim('desistiu', 60_000, { data, ajudas: { dicas: 2 } }));
    const nova = fim('resolvida', 30_000, { data });
    const herdada = herdarAjudasDoDia(est, { ...nova, ajudas: { ...SEM, verificou: 1 } });
    expect(herdada.ajudas).toEqual({ ...SEM, dicas: 2, verificou: 1 });
    // A segunda tentativa, desistida com mais ajudas, soma ao registro do dia.
    est = registrarFim(est, { ...herdada, fim: { tipo: 'desistiu', em: 1, tempo: 1 } });
    expect(registroDoDia(est, data)?.marcas).toEqual({ ...SEM, dicas: 2, verificou: 1 });
    const terceira = herdarAjudasDoDia(est, nova);
    est = registrarFim(est, terceira);
    expect(est.niveis[1]).toMatchObject({ resolvidas: 1, semAjudas: 0, melhor: null });
    expect(registroDoDia(est, data)).toMatchObject({ desfecho: 'feito', ajudas: ['2 dicas', 'verificar'] });
    // Sem ajudas antes, feito, ou outro dia: nada muda.
    const limpo = registrarFim(estatisticasVazias(), fim('desistiu', 1, { data }));
    expect(herdarAjudasDoDia(limpo, nova)).toBe(nova);
    expect(herdarAjudasDoDia(est, nova)).toBe(nova);
    expect(herdarAjudasDoDia(est, fim('resolvida', 1))).toEqual(expect.objectContaining({ ajudas: SEM }));
  });

  it('guarda só os últimos dias, em ordem', () => {
    let est = estatisticasVazias();
    const base = new Date(2024, 0, 1);
    for (let k = DIAS_GUARDADOS + 3; k >= 0; k--) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k);
      const data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      est = registrarFim(est, fim('resolvida', 1000, { data }));
    }
    expect(est.dias).toHaveLength(DIAS_GUARDADOS);
    expect(est.dias[0].data < est.dias[1].data).toBe(true);
    expect(est.dias[0].data).toBe('2024-01-05');
  });

  it('a semana: segunda a domingo, feito, não feito, hoje e o que ainda vem', () => {
    // 2026-12-17 é uma quinta.
    let est = registrarFim(estatisticasVazias(), fim('resolvida', 1, { data: '2026-12-14' }));
    est = registrarFim(est, fim('desistiu', 1, { data: '2026-12-15' }));
    const semana = semanaDoDia(est, '2026-12-17');
    expect(semana.map((d) => d.rotulo)).toEqual(['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']);
    expect(semana.map((d) => d.data)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    expect(semana.map((d) => d.marca)).toEqual(['feito', 'nao', 'nao', 'hoje', 'depois', 'depois', 'depois']);
    // Domingo: a semana começa na segunda anterior, mesmo virando o mês.
    expect(semanaDoDia(est, '2027-01-03')[0].data).toBe('2026-12-28');
    expect(semanaDoDia(est, '2026-12-14').map((d) => d.marca)[0]).toBe('feito');
  });
});

describe('guardar e ler', () => {
  it('ida e volta pelo texto', () => {
    const est = registrar(estatisticasVazias(), fim('resolvida', 300_000, { nivel: 2 }), fim('desistiu', 1, { data: '2026-12-17' }));
    expect(interpretarEstatisticas(JSON.stringify(est))).toEqual(est);
  });

  it('estragado ou de outra versão: do zero; o que der, aproveita', () => {
    expect(interpretarEstatisticas(null)).toEqual(estatisticasVazias());
    expect(interpretarEstatisticas('{')).toEqual(estatisticasVazias());
    expect(interpretarEstatisticas('{"v":2}')).toEqual(estatisticasVazias());
    expect(interpretarEstatisticas('[]')).toEqual(estatisticasVazias());
    const lido = interpretarEstatisticas(
      JSON.stringify({
        v: 1,
        niveis: { 1: { resolvidas: 2, semAjudas: 3, somaDoTempo: 1 }, 2: { resolvidas: 2, semAjudas: 1, somaDoTempo: 10, melhor: 4, recordeDe: 'l:1:1' }, 3: 'x' },
        dias: [
          { data: '2026-12-17', nivel: 9, desfecho: 'feito', tempo: 1 },
          { data: '17/12', nivel: 1, desfecho: 'feito', tempo: 1 },
          { data: '2026-12-16', nivel: 2, desfecho: 'outraVez', tempo: 5, ajudas: ['verificar', 3], caixas: [1] },
          null,
        ],
        contadas: ['l:1:1', 4],
      }),
    );
    expect(lido.niveis[1].resolvidas).toBe(0);
    expect(lido.niveis[2]).toEqual({ resolvidas: 2, semAjudas: 1, somaDoTempo: 10, melhor: 4, recordeDe: 'l:1:1' });
    expect(lido.niveis[3].resolvidas).toBe(0);
    expect(lido.dias).toEqual([
      { data: '2026-12-16', nivel: 2, desfecho: 'outraVez', tempo: 5, ajudas: ['verificar'], marcas: { ...SEM, dicas: 1 }, caixas: [0, 0, 0, 0, 0, 0, 0, 0, 0], viuSolucao: false },
    ]);
    expect(lido.contadas).toEqual(['l:1:1']);
    expect(interpretarEstatisticas('{"v":1}')).toEqual(estatisticasVazias());
  });
});
