import { describe, expect, it } from 'vitest';
import { dicas } from './motor/dicas';
import { DICA_MS, ENTRA_MS, FAISCAS, FESTA, FESTA_MS, RAPIDO, roteiroDoFechamento, roteiroDoPalpite, SOME_MS } from './roteiro';

const PONTO = dicas('ponto', 'canto');
const CANTO = dicas('canto', 'canto');
const TEMPO = dicas('tempo', 'canto');
const nomes = (sons: readonly { nome: string }[]) => sons.map((s) => s.nome);

describe('revelar', () => {
  it('uma casa a cada 85 ms, meio segundo ao todo, e a primeira na hora', () => {
    const { casas, festaEm, folhaEm } = roteiroDoPalpite(PONTO, null, false);
    expect(casas).toEqual([0, 85, 170, 255, 340]);
    expect(casas[4] + DICA_MS).toBe(500);
    expect([festaEm, folhaEm]).toEqual([null, null]);
  });

  it('cada nota junto com a sua casa; a escada sobe um degrau por letra certa', () => {
    const { sons, casas } = roteiroDoPalpite(PONTO, null, false);
    expect(nomes(sons)).toEqual(['nada', 'nada', 'lugar1', 'lugar2', 'lugar3']);
    expect(sons.map((s) => s.emMs)).toEqual(casas);
    expect(nomes(roteiroDoPalpite(TEMPO, null, false).sons)).toEqual(['outro', 'nada', 'nada', 'nada', 'lugar1']);
  });
});

describe('o fim', () => {
  it('acertou: a barra fecha aos 480 ms, o acorde vem depois da 5ª nota, e a folha 0,9 s depois', () => {
    const { sons, festaEm, folhaEm } = roteiroDoPalpite(CANTO, 'acertou', false);
    expect([festaEm, folhaEm]).toEqual([480, 480 + 900]);
    expect(nomes(sons)).toEqual(['lugar1', 'lugar2', 'lugar3', 'lugar4', 'lugar5', 'vitoria']);
    expect(sons[5].emMs).toBe(festaEm);
    expect(sons[4].emMs).toBeLessThan(festaEm!);
  });

  it('tudo na festa acaba antes de a folha subir', () => {
    const fins = [FESTA.barra, FESTA.salto + 4 * FESTA.entreSaltos, FESTA.luz, FESTA.brilho, FESTA.faiscasDepois + FESTA.faiscas, FESTA.apagar];
    expect(Math.max(...fins)).toBeLessThan(FESTA_MS);
    expect(FESTA.salto + 4 * FESTA.entreSaltos).toBeLessThanOrEqual(410);
  });

  it('não deu: sem festa, e uma nota calma com a folha', () => {
    const { sons, festaEm, folhaEm } = roteiroDoPalpite(TEMPO, 'naoDeu', false);
    expect([festaEm, folhaEm]).toEqual([null, 900]);
    expect(sons.at(-1)).toEqual({ nome: 'naoDeu', emMs: 900 });
  });
});

describe('movimento reduzido', () => {
  it('as dicas aparecem juntas, com as notas juntas e sem repetir', () => {
    const { casas, sons } = roteiroDoPalpite(PONTO, null, true);
    expect(casas).toEqual([0, 0, 0, 0, 0]);
    expect(sons).toEqual(['nada', 'lugar1', 'lugar2', 'lugar3'].map((nome) => ({ nome, emMs: 0 })));
  });

  it('acertou: a barra já formada e só o acorde; a folha vem logo', () => {
    expect(roteiroDoPalpite(CANTO, 'acertou', true)).toEqual({ casas: [0, 0, 0, 0, 0], sons: [{ nome: 'vitoria', emMs: 0 }], festaEm: 0, folhaEm: 300 });
    expect(roteiroDoPalpite(TEMPO, 'naoDeu', true).folhaEm).toBe(300);
  });
});

describe('a palavra que acaba na corrida', () => {
  it('certa: menos de 1 s, na ordem barra, voo, contador; e a palavra nova entra antes de tudo isso', () => {
    const r = roteiroDoFechamento(CANTO, 'certa', false);
    expect(r).toEqual({ casas: [0, 28, 56, 84, 112], sons: [{ nome: 'acerto', emMs: 230 }], festaEm: 230, voaEm: 450, contaEm: 690, entraEm: 180, saiEm: 720 });
    // Cada parte cabe no seu pedaço.
    expect(r.casas[4] + RAPIDO.dica).toBeLessThanOrEqual(230);
    expect(RAPIDO.festaEm + Math.max(RAPIDO.barra, RAPIDO.salto + 4 * RAPIDO.entreSaltos)).toBeLessThanOrEqual(450);
    expect(RAPIDO.voaEm + RAPIDO.voo).toBeLessThanOrEqual(RAPIDO.saiEm);
    expect(RAPIDO.contaEm + RAPIDO.pulso).toBeLessThan(1000);
    expect(RAPIDO.entraEm + ENTRA_MS).toBeLessThan(RAPIDO.voaEm);
  });

  it('errada: dá tempo de ver as dicas; a escada toca, e uma nota calma vem com a palavra nova', () => {
    const r = roteiroDoFechamento(TEMPO, 'errada', false);
    expect(r).toMatchObject({ casas: [0, 85, 170, 255, 340], festaEm: null, voaEm: null, contaEm: null, entraEm: 560, saiEm: 560 + SOME_MS });
    expect(r.casas[4] + DICA_MS).toBeLessThanOrEqual(r.entraEm);
    expect(r.sons.at(-1)).toEqual({ nome: 'naoDeu', emMs: 560 });
  });

  it('pulada: a nova entra quase junto, sem som', () => {
    expect(roteiroDoFechamento([], 'pulada', false)).toMatchObject({ casas: [], sons: [], entraEm: 60 });
  });

  it('movimento reduzido: a barra pronta por 300 ms, e a troca de uma vez', () => {
    expect(roteiroDoFechamento(CANTO, 'certa', true)).toEqual({ casas: [0, 0, 0, 0, 0], sons: [{ nome: 'acerto', emMs: 0 }], festaEm: 0, voaEm: null, contaEm: 300, entraEm: 300, saiEm: 300 });
    expect(roteiroDoFechamento(TEMPO, 'errada', true)).toMatchObject({ sons: [{ nome: 'naoDeu', emMs: 0 }], festaEm: null, entraEm: 300, saiEm: 300 });
    expect(roteiroDoFechamento([], 'pulada', true)).toMatchObject({ sons: [], entraEm: 0, saiEm: 0 });
  });
});

it('16 faíscas, 4 por emenda, metade para cada lado, em peças e anéis', () => {
  expect(FAISCAS).toHaveLength(16);
  expect([20, 40, 60, 80].map((x) => FAISCAS.filter((f) => f.x === x).length)).toEqual([4, 4, 4, 4]);
  expect(FAISCAS.filter((f) => f.dy < 0 && f.y === 0)).toHaveLength(8);
  expect(FAISCAS.filter((f) => f.dy > 0 && f.y === 100)).toHaveLength(8);
  expect(new Set(FAISCAS.map((f) => f.tipo))).toEqual(new Set(['certo', 'festa', 'anel']));
});
