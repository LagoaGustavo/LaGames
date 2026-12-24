import { describe, expect, it } from 'vitest';
import { mulberry32 } from './motor/aleatorio';
import { FORMACOES } from './motor/formacoes';
import { livres, mesaCheia, pares, type Formacao } from './motor/geometria';
import { gerar } from './motor/gerador';
import { VERSOES, jogar } from './motor/niveis';
import { formacaoDeMentira, livrePelaRegra, mesaDepois } from './provas/mesa';
import { FOLGA, encaixar, escolher, escolherPar, quemPrende, sob } from './toque';

/** A mesa num celular de 320 × 568, descontados as margens, o topo e os botões. */
const PEQUENO = { w: 304, h: 410 };
const AREAS = [PEQUENO, { w: 344, h: 482 }, { w: 344, h: 622 }, { w: 374, h: 686 }, { w: 540, h: 900 }];

/** O meio da peça i. */
function meio(f: Formacao, i: number, area = PEQUENO) {
  const e = encaixar(f, area);
  return [e.caixas[i].x + e.w / 2, e.caixas[i].y + e.h / 2] as const;
}

describe('encaixar', () => {
  it.each(FORMACOES.map((f) => [f.nome, f] as const))('%s cabe em todos os celulares, no meio', (_, f) => {
    for (const area of AREAS) {
      const e = encaixar(f, area);
      const x = e.caixas.map((c) => c.x);
      const y = e.caixas.map((c) => c.y);
      expect(Math.min(...x)).toBeGreaterThanOrEqual(0);
      expect(Math.min(...y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...x) + e.w).toBeLessThanOrEqual(area.w);
      expect(Math.max(...y) + e.h).toBeLessThanOrEqual(area.h);
      expect(e.h / e.w).toBeCloseTo(1.25, 1);
    }
  });

  it('as medidas prometidas no design: de 39 a 42 px em 320 px', () => {
    expect(FORMACOES.map((f) => encaixar(f, PEQUENO).w)).toEqual([42, 42, 39, 42, 39, 39, 39, 39]);
    expect(encaixar(FORMACOES[0], { w: 2000, h: 2000 }).w).toBe(72);
  });

  it('a camada de cima sobe para cima e para a esquerda', () => {
    const f = formacaoDeMentira('pilha', [[0, 0, 0], [0, 0, 1]]);
    const [embaixo, emCima] = encaixar(f, PEQUENO).caixas;
    expect(emCima.x).toBeLessThan(embaixo.x);
    expect(emCima.y).toBeLessThan(embaixo.y);
  });

  it('área ainda sem medida não vira peça de tamanho zero nem negativo', () => {
    expect(encaixar(FORMACOES[0], { w: 0, h: -100 })).toMatchObject({ w: 1, h: 1 });
  });
});

describe('escolher', () => {
  // Três lado a lado: a do meio está presa. Embaixo, longe, uma sozinha.
  const f = formacaoDeMentira('fila', [[0, 0, 0], [2, 0, 0], [4, 0, 0], [0, 6, 0]]);
  const cheia = mesaCheia(f);
  const e = encaixar(f, PEQUENO);

  it('no meio de cada peça livre, é ela', () => {
    for (const i of [0, 2, 3]) expect(escolher(f, e, cheia, ...meio(f, i))).toBe(i);
  });

  it('no meio da presa, nenhuma: as vizinhas ficam longe demais. Mas dá para saber em qual tocou', () => {
    expect(escolher(f, e, cheia, ...meio(f, 1))).toBe(-1);
    expect(sob(f, e, cheia, ...meio(f, 1))).toBe(1);
  });

  it('na beira da presa, vale a livre ao lado', () => {
    const { x, y } = e.caixas[1];
    expect(escolher(f, e, cheia, x + FOLGA, y + 5)).toBe(0);
    expect(escolher(f, e, cheia, x + FOLGA + 1, y + 5)).toBe(-1);
    expect(escolher(f, e, cheia, x + 5, y + 5, 0)).toBe(-1);
  });

  it('no vazio, a mais perto até a folga; nada depois dela', () => {
    const baixo = e.caixas[3].y + e.h;
    expect(escolher(f, e, cheia, meio(f, 3)[0], baixo + FOLGA)).toBe(3);
    expect(escolher(f, e, cheia, meio(f, 3)[0], baixo + FOLGA + 1)).toBe(-1);
    // Na diagonal também é a distância de verdade: 11 e 11 px dão 15,6.
    expect(escolher(f, e, cheia, e.caixas[3].x - 11, baixo + 11)).toBe(-1);
    expect(escolher(f, e, cheia, e.caixas[3].x - 9, baixo + 9)).toBe(3);
  });

  it('peça que já saiu não conta', () => {
    const resta = Uint8Array.from([0, 1, 1, 1]);
    expect(sob(f, e, resta, ...meio(f, 0))).toBe(-1);
    expect(escolher(f, e, resta, ...meio(f, 1))).toBe(1);
  });

  it('empilhadas, vale a de cima, em qualquer ordem da lista', () => {
    for (const lugares of [[[0, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 0, 0]]] as [number, number, number][][]) {
      const pilha = formacaoDeMentira('pilha', lugares);
      const cima = lugares.findIndex(([, , z]) => z === 1);
      expect(sob(pilha, encaixar(pilha, PEQUENO), mesaCheia(pilha), ...meio(pilha, 1 - cima))).toBe(cima);
    }
  });
});

describe('escolherPar', () => {
  const f = formacaoDeMentira('dupla', [[0, 0, 0], [2, 0, 0], [6, 0, 0]]);
  const cheia = mesaCheia(f);
  const e = encaixar(f, PEQUENO);
  const faces = [5, 8, 8];

  it('perto da borda, o par da escolhida ganha da peça sob o dedo', () => {
    const { x, y } = e.caixas[1];
    expect(escolher(f, e, cheia, x - 5, y + 20)).toBe(0);
    expect(escolherPar(f, e, cheia, faces, 2, x - 5, y + 20)).toBe(1);
  });

  it('no meio de outra peça, troca a escolha; na própria escolhida, devolve ela', () => {
    expect(escolherPar(f, e, cheia, faces, 2, ...meio(f, 0))).toBe(0);
    expect(escolherPar(f, e, cheia, faces, 2, ...meio(f, 2))).toBe(2);
    expect(escolherPar(f, e, cheia, faces, 2, meio(f, 2)[0], 400)).toBe(-1);
  });
});

describe('quemPrende', () => {
  it('as de cima ou, sem nenhuma, as dos dois lados', () => {
    const f = formacaoDeMentira('presa', [[0, 0, 0], [2, 0, 0], [4, 0, 0], [2, 0, 1]]);
    expect(quemPrende(f, mesaCheia(f), 1)).toEqual([3]);
    expect(quemPrende(f, Uint8Array.from([1, 1, 1, 0]), 1)).toEqual([0, 2]);
    expect(quemPrende(f, Uint8Array.from([1, 1, 0, 0]), 1)).toEqual([]);
  });

  it('tirando quem prende, a peça fica livre: em todas as formações', () => {
    for (const f of FORMACOES) {
      for (let i = 0; i < f.n; i++) {
        const resta = mesaCheia(f);
        for (let vez = 0; vez < 2; vez++) for (const j of quemPrende(f, resta, i)) resta[j] = 0;
        expect(livrePelaRegra(f, resta, i)).toBe(true);
      }
    }
  });
});

/** A conta de prototipos/mahjong/medir-toque.mjs: dedo com desvio normal de 2 mm em x e em y, na menor tela. */
describe('acerto do toque', () => {
  const MESAS = 60;
  const TOQUES = 100;
  const DESVIO = (2 * 160) / 25.4;

  it.each(FORMACOES.map((f) => [f.nome, f] as const))('%s: 95%% ou mais no primeiro toque, 98%% no par, 93%% ao trocar', (_, f) => {
    const s = mulberry32(99);
    const erro = () => Math.sqrt(-2 * Math.log(1 - s())) * Math.cos(2 * Math.PI * s()) * DESVIO;
    const e = encaixar(f, PEQUENO);
    let certo = 0;
    let par = 0;
    let trocou = 0;
    for (let k = 0; k < MESAS; k++) {
      const faces = gerar(f, 9, s);
      const { jogadas } = jogar(f, faces, VERSOES[0].jogador, s);
      const resta = mesaDepois(f, jogadas, Math.floor(s() * jogadas.length * 0.9));
      const soltas = livres(f, resta);
      const ps = pares(f, resta, faces);
      const perto = (i: number) => [e.caixas[i].x + e.w / 2 + erro(), e.caixas[i].y + e.h / 2 + erro()] as const;
      for (let v = 0; v < TOQUES; v++) {
        const alvo = soltas[Math.floor(s() * soltas.length)];
        if (escolher(f, e, resta, ...perto(alvo)) === alvo) certo++;
        const [a, b] = ps[Math.floor(s() * ps.length)];
        if (faces[escolherPar(f, e, resta, faces, a, ...perto(b))] === faces[a]) par++;
        if (faces[alvo] === faces[a] || escolherPar(f, e, resta, faces, a, ...perto(alvo)) === alvo) trocou++;
      }
    }
    const total = MESAS * TOQUES;
    expect(certo / total).toBeGreaterThanOrEqual(0.95);
    expect(par / total).toBeGreaterThanOrEqual(0.98);
    expect(trocou / total).toBeGreaterThanOrEqual(0.93);
  });
});
