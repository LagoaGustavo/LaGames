import { describe, expect, it } from 'vitest';
import { somarDias } from '../motor/dia';
import { LIVRES } from '../palavras/secretas';
import { acertosDe, apagarNumeros, DIAS_GUARDADOS, interpretarEstatisticas, palavrasDe, registrarFim, resultadoDoDia, SEM_ESTATISTICAS, type Estatisticas } from './estatisticas';
import type { Partida } from './regras';

const ERRADOS = ['senta', 'tempo', 'navio', 'casal', 'monte', 'lapis'];
const livre = (secreta: string, tentativas: number, agora = 1): Partida => ({
  id: `l:${agora}:${secreta}`,
  secreta,
  palpites: tentativas > 6 ? ERRADOS : [...ERRADOS.slice(0, tentativas - 1), secreta],
  exigente: false,
  fim: tentativas > 6 ? 'naoDeu' : 'acertou',
});
const doDia = (data: string, tentativas: number): Partida => ({ ...livre('verde', tentativas), id: `d:${data}`, data });
const contar = (...partidas: Partida[]) => partidas.reduce(registrarFim, SEM_ESTATISTICAS);

describe('registrar', () => {
  it('dia e livre em contas separadas', () => {
    const est = contar(doDia('2026-12-22', 3), livre('canto', 4), livre('praia', 4, 2), livre('noite', 7, 3));
    expect(est.dia).toEqual({ acertosEm: [0, 0, 1, 0, 0, 0], naoDeu: 0, ultimoAcerto: 3 });
    expect(est.livre).toEqual({ acertosEm: [0, 0, 0, 2, 0, 0], naoDeu: 1, ultimoAcerto: 4 });
    expect([palavrasDe(est.livre), acertosDe(est.livre)]).toEqual([3, 2]);
    expect(resultadoDoDia(est, '2026-12-22')).toEqual(doDia('2026-12-22', 3));
    expect(resultadoDoDia(est, '2026-12-23')).toBeNull();
  });

  it('cada partida conta uma vez só; no meio, não conta', () => {
    const partidas = [doDia('2026-12-22', 3), livre('canto', 4)];
    const est = contar(...partidas);
    for (const p of partidas) expect(registrarFim(est, p)).toBe(est);
    expect(registrarFim(est, { ...livre('praia', 1), palpites: ['senta'], fim: null })).toBe(est);
    // O mesmo dia, jogado de outro jeito (relógio mexido): vale o primeiro resultado.
    expect(registrarFim(est, doDia('2026-12-22', 1))).toBe(est);
  });

  it('guarda os dias em ordem, só os últimos', () => {
    const datas = Array.from({ length: DIAS_GUARDADOS + 5 }, (_, d) => somarDias('2026-12-22', d));
    const est = contar(...[...datas].reverse().map((d) => doDia(d, 2)));
    expect(est.dias.map((p) => p.data)).toEqual(datas.slice(-DIAS_GUARDADOS));
    expect(palavrasDe(est.dia)).toBe(datas.length);
  });

  it('as livres não voltam até saírem todas; aí recomeça, menos a última', () => {
    let est: Estatisticas = SEM_ESTATISTICAS;
    LIVRES.slice(0, -1).forEach((p, i) => (est = registrarFim(est, livre(p, 1, i))));
    expect(est.jogadas).toHaveLength(LIVRES.length - 1);
    est = registrarFim(est, livre(LIVRES.at(-1)!, 1, 9999));
    expect(est.jogadas).toEqual([LIVRES.at(-1)]);
    expect(palavrasDe(est.livre)).toBe(LIVRES.length);
    // Na segunda volta, a mesma palavra conta de novo: é outra partida.
    expect(palavrasDe(registrarFim(est, livre(LIVRES[0], 2, 10_000)).livre)).toBe(LIVRES.length + 1);
  });

  it('apagar zera os números, mas não deixa jogar o dia de novo nem repete as livres', () => {
    const antes = contar(doDia('2026-12-22', 3), livre('canto', 4));
    const est = apagarNumeros(antes);
    expect([palavrasDe(est.dia), palavrasDe(est.livre)]).toEqual([0, 0]);
    expect(resultadoDoDia(est, '2026-12-22')).not.toBeNull();
    expect(est.jogadas).toEqual(['canto']);
    expect(registrarFim(est, livre('canto', 4))).toBe(est);
  });
});

describe('ler o que estava guardado', () => {
  it('volta igual', () => {
    const est = contar(doDia('2026-12-21', 7), doDia('2026-12-22', 3), livre('canto', 4));
    expect(interpretarEstatisticas(JSON.stringify(est))).toEqual(est);
  });

  it('vazio, estragado ou de outra versão: começa do zero', () => {
    for (const ruim of [null, '', '{', '7', '[]', '{"v":2}']) expect(interpretarEstatisticas(ruim)).toEqual(SEM_ESTATISTICAS);
  });

  it('aproveita o que presta', () => {
    const est = contar(doDia('2026-12-22', 3), livre('canto', 4));
    const mexer = (campos: object) => interpretarEstatisticas(JSON.stringify({ ...est, ...campos }));
    expect(mexer({ livre: { acertosEm: [1, 2], naoDeu: 0 } })).toEqual({ ...est, livre: SEM_ESTATISTICAS.livre });
    expect(mexer({ livre: { ...est.livre, naoDeu: -1 } }).livre).toEqual(SEM_ESTATISTICAS.livre);
    expect(mexer({ dia: { ...est.dia, ultimoAcerto: 5 } }).dia.ultimoAcerto).toBeNull();
    expect(mexer({ dias: [7, { ...est.dias[0], secreta: '' }, livre('praia', 2), { ...est.dias[0], palpites: [], fim: null }, est.dias[0]] }).dias).toEqual(est.dias);
    expect(mexer({ jogadas: ['canto', 7, null], contadas: 'l:1' })).toMatchObject({ jogadas: ['canto'], contadas: [] });
  });
});
