import { describe, expect, it } from 'vitest';
import {
  PLACAR_INICIAL,
  PONTOS_DA_MAO_DE_ONZE,
  PONTOS_DA_PARTIDA,
  duplaDaOnze,
  duplaDe,
  especialDoPlacar,
  marcar,
  novaPartida,
  outraDupla,
  parceiroDe,
  proximoLugar,
  somar,
  vencedorDaPartida,
  type Placar,
} from './placar';

describe('duplas e lugares', () => {
  it('lugares 0 e 2 são a dupla 0; 1 e 3, a dupla 1', () => {
    expect([0, 1, 2, 3].map(duplaDe)).toEqual([0, 1, 0, 1]);
    expect(outraDupla(0)).toBe(1);
    expect(outraDupla(1)).toBe(0);
  });

  it('o parceiro fica em frente', () => {
    expect([0, 1, 2, 3].map(parceiroDe)).toEqual([2, 3, 0, 1]);
  });

  it('o mão gira no sentido do jogo: 0 → 1 → 2 → 3 → 0', () => {
    expect([0, 1, 2, 3].map(proximoLugar)).toEqual([1, 2, 3, 0]);
  });
});

describe('somar e marcar', () => {
  it('soma os tentos da dupla sem mexer no placar recebido', () => {
    const placar: Placar = Object.freeze([3, 5] as const);
    expect(somar(placar, 1, 3)).toEqual([3, 8]);
    expect(placar).toEqual([3, 5]);
  });

  it('o placar mostra no máximo 12', () => {
    expect(somar([10, 4], 0, 3)).toEqual([12, 4]);
    expect(somar([2, 11], 1, 12)).toEqual([2, 12]);
  });

  it('marcar: sem vencedor (melou nas três), ninguém marca', () => {
    const placar: Placar = [4, 6];
    expect(marcar(placar, { vencedor: null, tentos: 0 })).toBe(placar);
    expect(marcar(placar, { vencedor: 0, tentos: 6 })).toEqual([10, 6]);
  });
});

describe('fim da partida', () => {
  it('12 fecha a partida', () => {
    expect(PONTOS_DA_PARTIDA).toBe(12);
    expect(vencedorDaPartida([12, 5])).toBe(0);
    expect(vencedorDaPartida([3, 12])).toBe(1);
    expect(vencedorDaPartida([11, 11])).toBeNull();
    expect(vencedorDaPartida([0, 0])).toBeNull();
  });
});

describe('mão de onze e de ferro', () => {
  it.each([
    [[11, 5], 'onze', 0],
    [[5, 11], 'onze', 1],
    [[11, 0], 'onze', 0],
    [[11, 11], 'ferro', null],
    [[10, 10], null, null],
    [[0, 0], null, null],
  ] as const)('placar %j: %s, dupla da onze %s', (placar, especial, dupla) => {
    expect(PONTOS_DA_MAO_DE_ONZE).toBe(11);
    expect(especialDoPlacar(placar)).toBe(especial);
    expect(duplaDaOnze(placar)).toBe(dupla);
  });
});

describe('novaPartida (também a revanche)', () => {
  it('placar zerado e o mão sorteado entre os 4 lugares', () => {
    expect(novaPartida(() => 0)).toEqual({ placar: [0, 0], mao: 0 });
    expect(novaPartida(() => 0.5).mao).toBe(2);
    expect(novaPartida(() => 0.9999999).mao).toBe(3);
    expect(novaPartida(() => 0).placar).toBe(PLACAR_INICIAL);
    expect(Object.isFrozen(PLACAR_INICIAL)).toBe(true);
  });
});
