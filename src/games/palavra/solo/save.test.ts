import { describe, expect, it } from 'vitest';
import type { Partida } from './regras';
import { filtrarSave, guardarPartida, lerSave, resumoDoSave, semExigente, type SaveDoPalavra } from './save';

const HOJE = '2026-12-22';
const livre: Partida = { id: 'l:1:canto', secreta: 'canto', palpites: ['senta'], exigente: true, fim: null };
const doDia = (data: string, resto: Partial<Partida> = {}): Partida => ({ id: `d:${data}`, data, secreta: 'verde', palpites: ['senta', 'tempo'], exigente: true, fim: null, ...resto });
const ler = (save: unknown) => lerSave(JSON.parse(JSON.stringify(save)), HOJE);

describe('guardar', () => {
  it('cada partida no seu lugar; a última jogada é a ativa', () => {
    const um = guardarPartida(null, livre)!;
    expect(um).toEqual({ v: 1, ativa: 'livre', livre });
    const dois = guardarPartida(um, doDia(HOJE))!;
    expect(dois).toEqual({ v: 1, ativa: 'dia', dia: doDia(HOJE), livre });
    expect(resumoDoSave(dois)).toBe('Palavra do dia · tentativa 3 de 6');
    expect(resumoDoSave(um)).toBe('Jogo livre · tentativa 2 de 6');
  });

  it('a que terminou sai, e a outra vira a ativa; sem nenhuma, não há save', () => {
    const save: SaveDoPalavra = { v: 1, ativa: 'dia', dia: doDia(HOJE), livre };
    const semDia = guardarPartida(save, doDia(HOJE, { palpites: ['verde'], fim: 'acertou' }));
    expect(semDia).toEqual({ v: 1, ativa: 'livre', livre });
    expect(guardarPartida(semDia, { ...livre, palpites: ['canto'], fim: 'acertou' })).toBeNull();
  });

  it('filtrar tira só a que não passa, e acerta a ativa', () => {
    const save: SaveDoPalavra = { v: 1, ativa: 'dia', dia: doDia(HOJE), livre };
    expect(filtrarSave(save, () => true)).toBe(save);
    expect(filtrarSave(save, (p) => p.id === livre.id)).toEqual({ v: 1, ativa: 'livre', livre });
    expect(filtrarSave(save, () => false)).toBeNull();
  });

  it('desligar o exigente vale na hora, para as duas', () => {
    const save = semExigente({ v: 1, ativa: 'dia', dia: doDia(HOJE), livre });
    expect([save.dia?.exigente, save.livre?.exigente]).toEqual([false, false]);
    expect(semExigente({ v: 1, ativa: 'livre', livre })).toEqual({ v: 1, ativa: 'livre', livre: { ...livre, exigente: false } });
  });
});

describe('ler', () => {
  it('nada guardado não é erro', () => {
    for (const nada of [null, undefined]) expect(lerSave(nada, HOJE)).toEqual({ save: null, descartou: false, mudou: false });
  });

  it('volta igual', () => {
    const save: SaveDoPalavra = { v: 1, ativa: 'livre', dia: doDia(HOJE), livre };
    expect(ler(save)).toEqual({ save, descartou: false, mudou: false });
  });

  it('a de ontem fica; a mais velha some sem aviso, e a de um dia que ainda não chegou também', () => {
    const com = (data: string) => ler({ v: 1, ativa: 'dia', dia: doDia(data), livre });
    expect(com('2026-12-21').save?.dia?.data).toBe('2026-12-21');
    // O relógio do celular estava adiantado, e foi acertado.
    for (const data of ['2026-12-20', '2026-12-23']) expect(com(data)).toEqual({ save: { v: 1, ativa: 'livre', livre }, descartou: false, mudou: true });
    expect(ler({ v: 1, ativa: 'dia', dia: doDia('2026-12-20') })).toEqual({ save: null, descartou: false, mudou: true });
  });

  it('estragado: perde só a partida ruim, e avisa', () => {
    expect(ler({ v: 1, ativa: 'dia', dia: { ...doDia(HOJE), secreta: 7 }, livre })).toEqual({ save: { v: 1, ativa: 'livre', livre }, descartou: true, mudou: true });
    // Trocadas de lugar, ou já terminada: não são o que este save guarda.
    expect(ler({ v: 1, ativa: 'dia', dia: livre }).descartou).toBe(true);
    expect(ler({ v: 1, ativa: 'livre', livre: { ...livre, palpites: ['canto'], fim: 'acertou' } })).toEqual({ save: null, descartou: true, mudou: true });
    for (const ruim of [7, 'canto', [], {}, { v: 2, ativa: 'dia', dia: doDia(HOJE) }]) expect(ler(ruim)).toEqual({ save: null, descartou: true, mudou: true });
    expect(ler({ v: 1, ativa: 'xis', livre }).save?.ativa).toBe('livre');
  });
});
