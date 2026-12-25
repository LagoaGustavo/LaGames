import { describe, expect, it } from 'vitest';
import { LONGO, PESADO } from '../provas/longo';
import { aoAcaso, formacaoDeMentira, mesaDepois, reproduzir } from '../provas/mesa';
import { porForcaBruta, porJogadas } from '../provas/porJogadas';
import { embaralhar, mulberry32 } from './aleatorio';
import { FORMACOES, formacaoPorId } from './formacoes';
import { livre, mesaCheia, type Formacao, type Resta } from './geometria';
import { gerar } from './gerador';
import { jogar } from './niveis';
import { rearranjar, rumoAoPar, temSaida } from './saida';

/** Duas empilhadas e duas soltas. */
const TORRE = formacaoDeMentira('torre e soltas', [[0, 0, 0], [0, 0, 1], [4, 0, 0], [8, 0, 0]]);

/** 16 peças em 3 camadas. Com desenhos ao acaso, umas têm saída, outras não. */
const PILHA = formacaoDeMentira('pilha', [
  ...[0, 2].flatMap((y) => [0, 2, 4, 6].map((x) => [x, y, 0] as const)),
  ...[0, 2].flatMap((y) => [1, 3, 5].map((x) => [x, y, 1] as const)),
  [2, 1, 2],
  [4, 1, 2],
]);

const contagem = (faces: readonly number[], resta: Resta) => faces.filter((_, i) => resta[i]).sort((a, b) => a - b);

/** Mesas com o máximo de quartetos, jogadas ao acaso. */
function* partidas(quantas: number, semente: number) {
  const sorteio = mulberry32(semente);
  for (const f of FORMACOES) {
    for (let k = 0; k < quantas; k++) {
      const faces = gerar(f, Math.floor(f.n / 4), sorteio);
      yield { f, faces, sorteio, ...jogar(f, faces, aoAcaso, sorteio) };
    }
  }
}

describe('temSaida', () => {
  it('casos à mão', () => {
    expect(temSaida(TORRE, [0, 0, 1, 1], mesaCheia(TORRE))).toEqual({ tem: false, ordem: [] });
    expect(temSaida(TORRE, [0, 1, 1, 0], mesaCheia(TORRE))).toEqual({ tem: true, ordem: [[1, 2], [3, 0]] });
    expect(temSaida(TORRE, [5, 5, 5, 5], mesaCheia(TORRE)).tem).toBe(true);
    expect(temSaida(TORRE, [-1, -1, -1, -1], new Uint8Array(4))).toEqual({ tem: true, ordem: [] });
  });

  it('uma peça devolvida em cima de um buraco: a do fundo sai depois dela', () => {
    const f = formacaoDeMentira('buraco', [[8, 0, 0], [0, 0, 2], [0, 0, 1], [0, 0, 0], [4, 0, 0]]);
    expect(temSaida(f, [1, 1, -1, 0, 0], Uint8Array.of(1, 1, 0, 1, 1))).toEqual({ tem: true, ordem: [[0, 1], [3, 4]] });
  });

  it('volta atrás direito: ao desistir de uma escolha, desfaz também os pares que ela forçou', () => {
    // Raras (umas 4 em 30 mil posições): sem o `forcados.forEach(abrir)` de `procurar`, estas pareceriam sem saída.
    const casos: [string, number[]][] = [
      ['curta-janela', [-1, 4, -1, -1, -1, 7, 10, 9, 0, 9, 2, 11, 9, 7, -1, -1, 5, 7, 9, 1, 11, -1, 11, 11, 5, -1, 3, 0, 1, 4, 10, 7, 3, 8, 4, 3, 3, 6, 1, 4, 1, 6, -1, -1, 8, -1, -1, 2]],
      ['curta-balaio', [2, 7, -1, -1, 9, 9, 8, 7, 6, 9, 3, 4, 2, 9, 0, -1, 11, 0, 1, 3, 6, 4, -1, 4, 1, 5, 5, 1, -1, 0, 10, 2, 3, 3, 1, 11, 0, -1, -1, 11, -1, 10, -1, 2, 8, 11, -1, 4]],
    ];
    for (const [id, faces] of casos) {
      const f = formacaoPorId(id)!;
      const resta = Uint8Array.from(faces, (d) => (d < 0 ? 0 : 1));
      const { tem, ordem } = temSaida(f, faces, resta);
      expect(tem, id).toBe(true);
      expect(reproduzir(f, faces, resta, ordem)).toBeNull();
    }
  });

  it('não mexe na mesa que recebe', () => {
    const resta = mesaCheia(TORRE);
    temSaida(TORRE, [0, 1, 1, 0], resta);
    expect(resta).toEqual(mesaCheia(TORRE));
  });

  it('desenho com número errado de peças é erro', () => {
    expect(() => temSaida(TORRE, [0, 0, 0, 1], mesaCheia(TORRE))).toThrow('2 ou 4 peças');
  });

  it('igual à força bruta e à conta por jogadas, em pilhas pequenas ao acaso', PESADO, () => {
    const sorteio = mulberry32(20261223);
    const vezes = { com: 0, sem: 0 };
    for (let k = 0; k < (LONGO ? 20_000 : 400); k++) {
      const faces = embaralhar([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3], sorteio);
      const { tem, ordem } = temSaida(PILHA, faces, mesaCheia(PILHA));
      expect(porForcaBruta(PILHA, faces, mesaCheia(PILHA))).toBe(tem);
      expect(porJogadas(PILHA, faces, mesaCheia(PILHA))).toBe(tem);
      if (tem) expect(reproduzir(PILHA, faces, mesaCheia(PILHA), ordem)).toBeNull();
      vezes[tem ? 'com' : 'sem']++;
    }
    expect(vezes.com).toBeGreaterThan(20);
    expect(vezes.sem).toBeGreaterThan(20);
    if (LONGO) console.log('Pilhas pequenas:', vezes);
  });

  it('igual à conta por jogadas no meio de partidas de verdade', PESADO, () => {
    const vezes = { com: 0, sem: 0, soEsta: 0, naoSei: 0 };
    for (const { f, faces, jogadas, sorteio } of partidas(LONGO ? 1000 : 25, 77)) {
      const resta = mesaDepois(f, jogadas, Math.floor(sorteio() * (jogadas.length + 1)));
      const { tem, ordem } = temSaida(f, faces, resta);
      if (tem === null) {
        vezes.naoSei++;
        continue;
      }
      if (tem) expect(reproduzir(f, faces, resta, ordem)).toBeNull();
      const outra = porJogadas(f, faces, resta, 1500);
      if (outra === null) vezes.soEsta++;
      else expect(outra).toBe(tem);
      vezes[tem ? 'com' : 'sem']++;
    }
    expect(vezes.com).toBeGreaterThan(50);
    expect(vezes.sem).toBeGreaterThan(20);
    expect(vezes.naoSei).toBeLessThanOrEqual(LONGO ? 4 : 0); // raríssimo: umas 4 em cada milhão de posições
    expect(vezes.soEsta).toBeLessThan((vezes.com + vezes.sem) / 50);
    if (LONGO) console.log('Meio de partida:', vezes);
  });

  it('no limite de contas responde "não sei", nunca um palpite', PESADO, () => {
    let duvidas = 0;
    for (const { f, faces, jogadas } of partidas(LONGO ? 200 : 6, 5)) {
      for (const quantas of [0, jogadas.length >> 1]) {
        const resta = mesaDepois(f, jogadas, quantas);
        const certa = temSaida(f, faces, resta).tem;
        for (const limite of [0, 20, 40, 60]) {
          const { tem, ordem } = temSaida(f, faces, resta, limite);
          if (tem === null) {
            duvidas++;
            expect(ordem).toEqual([]);
          } else expect(tem).toBe(certa);
        }
      }
    }
    expect(duvidas).toBeGreaterThan(20);
  });
});

describe('rumoAoPar', () => {
  const pilha = (faces: readonly number[]) => formacaoDeMentira('uma em cima da outra', faces.map((_, z) => [0, 0, z] as const));

  it('já com a igual livre, não há o que abrir', () => {
    expect(rumoAoPar(TORRE, [0, 0, 1, 1], Uint8Array.from([1, 0, 1, 1]), [1], 4)).toBeNull();
  });

  it('numa pilha, vai pegando as de cima; se não couberem no espaço, não há caminho', () => {
    for (const [lugares, primeira] of [[4, 7], [1, null]] as const) {
      const faces = [0, 1, 2, 3, 0, 1, 2, 3];
      expect(rumoAoPar(pilha(faces), faces, mesaCheia(pilha(faces)), [], lugares)).toBe(primeira);
    }
  });

  it('com o espaço cheio, devolve uma', () => {
    // Quatro soltas guardadas; na mesa, as iguais a elas estão embaixo de um par que pede um lugar.
    const f = formacaoDeMentira('quatro pilhas', [[0, 0, 0], [4, 0, 0], [8, 0, 0], [12, 0, 0], [0, 0, 1], [4, 0, 1], [8, 0, 1], [12, 0, 1], [16, 0, 0], [20, 0, 0], [24, 0, 0], [28, 0, 0]]);
    const faces = [0, 1, 2, 3, 4, 4, 5, 5, 0, 1, 2, 3];
    const resta = Uint8Array.from([1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]);
    expect(rumoAoPar(f, faces, resta, [8, 9, 10, 11], 4)).toBe(~8);
    expect(resta).toEqual(Uint8Array.from([1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]));
  });

  it('em mesas travadas de verdade, seguir o rumo sempre chega a um par', PESADO, () => {
    const vezes = { chegou: 0, semCaminho: 0 };
    for (const { f, faces, resta, limpou } of partidas(LONGO ? 500 : 15, 41)) {
      if (limpou) continue;
      const r = Uint8Array.from(resta);
      let espaco: number[] = [];
      const temPar = () => faces.some((d, i) => livre(f, r, i) && espaco.some((g) => faces[g] === d));
      for (let passos = 0; !temPar(); passos++) {
        const j = rumoAoPar(f, faces, r, espaco, 4);
        if (j === null) {
          expect(passos).toBe(0); // quem começou a andar chega
          vezes.semCaminho++;
          break;
        }
        expect(passos).toBeLessThan(8);
        if (j < 0) {
          r[~j] = 1;
          espaco = espaco.filter((g) => g !== ~j);
        } else {
          expect(livre(f, r, j) && espaco.length < 4).toBe(true);
          r[j] = 0;
          espaco.push(j);
        }
      }
      if (temPar()) vezes.chegou++;
    }
    expect(vezes.chegou).toBeGreaterThan(20);
    if (LONGO) console.log('Rumo ao par:', vezes);
  });
});

describe('rearranjar', () => {
  function conferir(f: Formacao, faces: readonly number[], resta: Resta, nova: { faces: number[]; resta: Resta }) {
    expect(contagem(nova.faces, nova.resta)).toEqual(contagem(faces, resta));
    for (let i = 0; i < f.n; i++) expect(nova.faces[i] === -1).toBe(nova.resta[i] === 0);
    const { tem, ordem } = temSaida(f, nova.faces, nova.resta);
    expect(tem).toBe(true);
    expect(reproduzir(f, nova.faces, nova.resta, ordem)).toBeNull();
    // Nenhuma peça aparece no ar.
    for (let i = 0; i < f.n; i++) if (nova.resta[i]) for (const b of f.abaixo[i]) expect(nova.resta[b]).toBe(1);
  }

  it('partida travada ganha saída, com os mesmos desenhos', PESADO, () => {
    const vezes = { travadas: 0, mudaramDeLugar: 0 };
    for (const { f, faces, resta, limpou, sorteio } of partidas(LONGO ? 2000 : 30, 8)) {
      if (limpou) continue;
      const nova = rearranjar(f, faces, resta, sorteio);
      conferir(f, faces, resta, nova);
      vezes.travadas++;
      if (nova.resta.join() !== resta.join()) vezes.mudaramDeLugar++;
    }
    expect(vezes.travadas).toBeGreaterThan(30);
    if (LONGO) console.log('Rearranjos:', vezes);
  });

  it('duas empilhadas não têm saída no lugar: mudam para onde dá', () => {
    const resta = Uint8Array.from([1, 1, 0, 0]);
    const faces = [7, 7, -1, -1];
    const nova = rearranjar(TORRE, faces, resta, mulberry32(4));
    conferir(TORRE, faces, resta, nova);
    expect(nova.resta).not.toEqual(resta);
    expect(resta).toEqual(Uint8Array.from([1, 1, 0, 0]));
  });

  it('peça devolvida sem as de baixo desce até ter apoio', () => {
    const pilha = formacaoDeMentira('três pilhas', [0, 4, 8].flatMap((x) => [0, 1, 2].map((z) => [x, 0, z] as const)).concat([[12, 0, 0]]));
    const faces = [-1, -1, 3, 5, -1, -1, 5, -1, -1, 3];
    const nova = rearranjar(pilha, faces, Uint8Array.from(faces, (d) => (d < 0 ? 0 : 1)), mulberry32(2));
    conferir(pilha, faces, Uint8Array.from(faces, (d) => (d < 0 ? 0 : 1)), nova);
    expect([...nova.resta]).toEqual([1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });

  it('a mesma semente dá o mesmo rearranjo', () => {
    const faces = gerar(FORMACOES[0], 12, mulberry32(1));
    const resta = mesaCheia(FORMACOES[0]);
    expect(rearranjar(FORMACOES[0], faces, resta, mulberry32(9))).toEqual(rearranjar(FORMACOES[0], faces, resta, mulberry32(9)));
  });
});
