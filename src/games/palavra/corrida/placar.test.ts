import { describe, expect, it } from 'vitest';
import { chegouAntes, fitaDo, placarDa } from './placar';
import type { Como, Corredor, Corrida } from './tipos';

/** Cada pessoa: quando acertou cada palavra (ms); 'x' e 'p' são as erradas e as puladas. */
function corrida(pessoas: Record<string, (number | 'x' | 'p')[]>): Corrida {
  const corredor = (palavras: (number | 'x' | 'p')[]): Corredor => ({
    entrouEm: 0,
    palavra: palavras.length,
    palpites: [],
    anterior: null,
    fechadas: palavras.map((em) => ({ como: (em === 'x' ? 'errada' : em === 'p' ? 'pulada' : 'certa') as Como, em: typeof em === 'number' ? em : 999, palpites: 3 })),
  });
  return {
    numero: 1,
    meta: 10,
    comecaEm: 0,
    ultimoPalpiteEm: 0,
    acabou: null,
    sequencia: [],
    pessoas: Object.fromEntries(Object.entries(pessoas).map(([id, palavras]) => [id, corredor(palavras)])),
  };
}
const curto = (c: Corrida) => placarDa(c).map(({ id, certas, lugar }) => `${lugar} ${id} ${certas}`);

describe('placar', () => {
  it('na frente, quem acertou mais; empatou, fica na frente quem chegou antes àquele número', () => {
    expect(curto(corrida({ ana: [10, 50], bia: [20, 40], caio: [5], duda: [1, 2, 90] }))).toEqual(['1 duda 3', '2 bia 2', '3 ana 2', '4 caio 1']);
  });

  it('só a última CERTA conta para o desempate: errar ou pular depois não atrasa ninguém', () => {
    expect(curto(corrida({ ana: [10, 'x', 'p'], bia: [11] }))).toEqual(['1 ana 1', '2 bia 1']);
    expect(curto(corrida({ ana: ['x', 'x', 30], bia: [31, 'x'] }))).toEqual(['1 ana 1', '2 bia 1']);
  });

  it('o mesmo milissegundo divide o lugar, e o seguinte pula', () => {
    expect(curto(corrida({ ana: [10, 50], bia: [20, 50], caio: [60, 70], duda: [1] }))).toEqual(['1 ana 2', '1 bia 2', '3 caio 2', '4 duda 1']);
  });

  it('com zero, dividem o último lugar; todo mundo com zero, dividem o único', () => {
    expect(curto(corrida({ ana: ['x'], bia: [9], caio: [], duda: ['p'] }))).toEqual(['1 bia 1', '2 ana 0', '2 caio 0', '2 duda 0']);
    expect(curto(corrida({ ana: [], bia: ['x'] }))).toEqual(['1 ana 0', '1 bia 0']);
  });
});

describe('fita', () => {
  const placar = placarDa(corrida({ ana: [1, 2, 3, 4, 5], bia: [1, 2, 3, 4], caio: [1, 2, 3], duda: [1, 2], edu: [1] }));
  const fita = (eu: string) => fitaDo(placar, eu).map((l) => l.id);

  it('em 1º: eu e as duas seguintes', () => expect(fita('ana')).toEqual(['ana', 'bia', 'caio']));
  it('em 2º: quem lidera, eu e a seguinte', () => expect(fita('bia')).toEqual(['ana', 'bia', 'caio']));
  it('em 3º e no meio: quem lidera, quem está logo acima, e eu', () => {
    expect(fita('caio')).toEqual(['ana', 'bia', 'caio']);
    expect(fita('duda')).toEqual(['ana', 'caio', 'duda']);
  });
  it('em último', () => expect(fita('edu')).toEqual(['ana', 'duda', 'edu']));
  it('em dupla, só os dois', () => {
    const dupla = placarDa(corrida({ ana: [1], bia: [] }));
    expect(fitaDo(dupla, 'bia').map((l) => l.id)).toEqual(['ana', 'bia']);
    expect(fitaDo(dupla, 'ana').map((l) => l.id)).toEqual(['ana', 'bia']);
  });
});

it('"chegou antes" só para quem passou alguém com o mesmo número', () => {
  const placar = placarDa(corrida({ ana: [10], bia: [20], caio: [30], duda: [1, 2], edu: [30], fabi: [] , gil: []}));
  expect(placar.map((l, i) => [l.id, chegouAntes(placar, i)])).toEqual([
    ['duda', false],
    ['ana', true],
    ['bia', true],
    ['caio', false],
    ['edu', false],
    ['fabi', false],
    ['gil', false],
  ]);
});
