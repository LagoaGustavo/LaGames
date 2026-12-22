import { describe, expect, it } from 'vitest';
import { BARALHO, CARTAS_NA_MAO, LUGARES, NAIPES, POSTOS, ehCarta, naipeDe, postoDe, proximoPosto, type Posto } from './cartas';

describe('o baralho', () => {
  it('tem 40 cartas, todas diferentes', () => {
    expect(BARALHO).toHaveLength(40);
    expect(new Set(BARALHO).size).toBe(40);
  });

  it('não tem 8, 9, 10 nem coringa: 10 postos × 4 naipes', () => {
    for (const posto of POSTOS) expect(BARALHO.filter((c) => postoDe(c) === posto)).toHaveLength(4);
    for (const naipe of NAIPES) expect(BARALHO.filter((c) => naipeDe(c) === naipe)).toHaveLength(10);
    for (const fora of ['8', '9', '10', 'X']) expect(BARALHO.some((c) => c.startsWith(fora))).toBe(false);
  });

  it('ordem comum do mais fraco ao mais forte: 4 5 6 7 Q J K A 2 3', () => {
    expect(POSTOS.join(' ')).toBe('4 5 6 7 Q J K A 2 3');
  });

  it('naipes na ordem das manilhas: ouros < espadas < copas < paus', () => {
    expect(NAIPES.join('')).toBe('oecp');
  });

  it('a mesa: 4 lugares e 3 cartas para cada um', () => {
    expect(LUGARES).toBe(4);
    expect(CARTAS_NA_MAO).toBe(3);
  });

  it('não dá para mexer no baralho', () => {
    expect(Object.isFrozen(BARALHO)).toBe(true);
    expect(Object.isFrozen(POSTOS)).toBe(true);
    expect(Object.isFrozen(NAIPES)).toBe(true);
  });
});

describe('posto e naipe', () => {
  it.each([
    ['7c', '7', 'c'],
    ['Qp', 'Q', 'p'],
    ['3o', '3', 'o'],
    ['Ae', 'A', 'e'],
  ] as const)('%s: posto %s, naipe %s', (carta, posto, naipe) => {
    expect(postoDe(carta)).toBe(posto);
    expect(naipeDe(carta)).toBe(naipe);
  });
});

describe('ehCarta', () => {
  it('aceita as 40', () => {
    for (const carta of BARALHO) expect(ehCarta(carta)).toBe(true);
  });

  it.each([['8c'], ['10o'], ['Kx'], ['kc'], [''], ['Kcc'], [7], [null], [undefined], [{}], [['Kc']]])('recusa %j', (valor) => {
    expect(ehCarta(valor)).toBe(false);
  });
});

describe('ciclo da vira', () => {
  it.each([
    ['4', '5'],
    ['5', '6'],
    ['6', '7'],
    ['7', 'Q'],
    ['Q', 'J'],
    ['J', 'K'],
    ['K', 'A'],
    ['A', '2'],
    ['2', '3'],
    ['3', '4'],
  ] as const)('depois do %s vem o %s', (posto, seguinte) => {
    expect(proximoPosto(posto)).toBe(seguinte);
  });

  it('fecha: 10 passos voltam ao começo, passando por todos', () => {
    let posto: Posto = '4';
    const vistos = new Set<Posto>();
    for (let k = 0; k < 10; k++) {
      vistos.add(posto);
      posto = proximoPosto(posto);
    }
    expect(posto).toBe('4');
    expect(vistos.size).toBe(10);
  });
});
