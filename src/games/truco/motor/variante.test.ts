import { describe, expect, it } from 'vitest';
import { BARALHO, NAIPES, postoDe, proximoPosto } from './cartas';
import { PAULISTA } from './variante';

describe('PAULISTA', () => {
  it('escada 1-3-6-9-12', () => {
    expect(PAULISTA.nome).toBe('paulista');
    expect(PAULISTA.escada).toEqual([1, 3, 6, 9, 12]);
  });

  it('vira J: as manilhas são os K, de ouros a paus (zap por último)', () => {
    expect(PAULISTA.manilhas('Jo')).toEqual(['Ko', 'Ke', 'Kc', 'Kp']);
  });

  it('vira 3: as manilhas são os 4 (o ciclo fecha)', () => {
    expect(PAULISTA.manilhas('3c')).toEqual(['4o', '4e', '4c', '4p']);
  });

  it('para cada uma das 40 viras: as 4 cartas do posto seguinte, o naipe da vira não importa', () => {
    for (const vira of BARALHO) {
      const posto = proximoPosto(postoDe(vira));
      expect(PAULISTA.manilhas(vira)).toEqual(NAIPES.map((n) => `${posto}${n}`));
    }
  });

  it('não dá para mexer na variante', () => {
    expect(Object.isFrozen(PAULISTA)).toBe(true);
    expect(Object.isFrozen(PAULISTA.escada)).toBe(true);
  });
});
