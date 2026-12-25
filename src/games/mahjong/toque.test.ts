import { describe, expect, it } from 'vitest';
import { mulberry32 } from './motor/aleatorio';
import { FORMACOES } from './motor/formacoes';
import { livres, mesaCheia, type Formacao } from './motor/geometria';
import { gerar } from './motor/gerador';
import { VERSOES, jogar } from './motor/niveis';
import { formacaoDeMentira, livrePelaRegra, mesaDepois } from './provas/mesa';
import { DEGRAU, DUPLO, DUPLO_NO_ESPACO, FOLGA, FOLGA_NA_PRESA, encaixar, escolher, quemPrende, repetido, sob, type Encaixe } from './toque';

/** A mesa num celular de 320 × 568, descontados as margens, o espaço, o recado e os botões. */
const PEQUENO = { w: 308, h: 408 };
const AREAS = [PEQUENO, { w: 348, h: 460 }, { w: 348, h: 592 }, { w: 378, h: 656 }, { w: 528, h: 870 }];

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
      expect(Math.min(...x)).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.min(...y)).toBeGreaterThanOrEqual(-1e-9);
      // A espessura também cabe, e sobra o mesmo dos dois lados.
      const [direita, baixo] = [area.w - Math.max(...x) - e.w * (1 + DEGRAU.x), area.h - Math.max(...y) - e.h * (1 + DEGRAU.y)];
      expect(direita).toBeGreaterThanOrEqual(-1e-9);
      expect(baixo).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.min(...x)).toBeCloseTo(direita);
      expect(Math.min(...y)).toBeCloseTo(baixo);
      expect(e.h / e.w).toBe(1.25);
    }
  });

  it('39,5 px de largura ou mais em 320 px, e nunca mais que 72', () => {
    for (const f of FORMACOES) expect(encaixar(f, PEQUENO).w, f.nome).toBeGreaterThanOrEqual(39.5);
    expect(encaixar(FORMACOES[0], { w: 2000, h: 2000 }).w).toBe(72);
  });

  it('a camada de cima sobe para cima e para a esquerda', () => {
    const f = formacaoDeMentira('pilha', [[0, 0, 0], [0, 0, 1]]);
    const [embaixo, emCima] = encaixar(f, PEQUENO).caixas;
    expect(emCima.x).toBeLessThan(embaixo.x);
    expect(emCima.y).toBeLessThan(embaixo.y);
  });

  it('área ainda sem medida não vira peça de tamanho zero nem negativo', () => {
    expect(encaixar(FORMACOES[0], { w: 0, h: -100 })).toMatchObject({ w: 1, h: 1.25 });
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

  it('na beira da presa, vale a livre ao lado, mas a folga é curta', () => {
    const { x, y } = e.caixas[1];
    expect(escolher(f, e, cheia, x + FOLGA_NA_PRESA, y + 5)).toBe(0);
    expect(escolher(f, e, cheia, x + FOLGA_NA_PRESA + 1, y + 5)).toBe(-1);
    expect(escolher(f, e, cheia, x + 2, y + 5, 0, 0)).toBe(-1);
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

describe('a lateral também é da peça', () => {
  /** O contorno do bloco, a face e a espessura, no sentido do relógio. */
  const contorno = ({ w, h }: Encaixe, { x, y }: { x: number; y: number }) => {
    const [dx, dy] = [w * DEGRAU.x, h * DEGRAU.y];
    return [[0, 0], [w, 0], [w + dx, dy], [w + dx, h + dy], [dx, h + dy], [0, h]].map(([a, b]) => [x + a, y + b]);
  };
  const dentro = (pontas: number[][], x: number, y: number) =>
    pontas.every(([ax, ay], k) => {
      const [bx, by] = pontas[(k + 1) % pontas.length];
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0;
    });

  it.each(FORMACOES.map((f) => [f.nome, f] as const))('%s: em cada ponto, vale a peça que se vê nele', (_, f) => {
    const e = encaixar(f, PEQUENO);
    const s = mulberry32(5);
    // As peças na ordem em que a tela as desenha: a última cobre as outras.
    const ordem = [...f.pos.keys()].sort((a, b) => f.pos[a].z - f.pos[b].z || f.pos[a].y - f.pos[b].y || f.pos[a].x - f.pos[b].x);
    for (const some of [0, 0.3, 0.6]) {
      const resta = mesaCheia(f).map((tem) => (s() < some ? 0 : tem));
      const blocos = ordem.filter((i) => resta[i]).map((i) => [i, contorno(e, e.caixas[i])] as const);
      for (let k = 0; k < 1500; k++) {
        const [x, y] = [s() * PEQUENO.w, s() * PEQUENO.h];
        const vista = blocos.filter(([, pontas]) => dentro(pontas, x, y)).at(-1)?.[0] ?? -1;
        expect(sob(f, e, resta, x, y)).toBe(vista);
        if (vista >= 0 && livrePelaRegra(f, resta, vista)) expect(escolher(f, e, resta, x, y)).toBe(vista);
      }
    }
  });
});

describe('toque repetido', () => {
  const antes = { x: 100, y: 50, quando: 1000 };

  it('só no mesmo ponto e logo em seguida', () => {
    for (const limite of [DUPLO, DUPLO_NO_ESPACO]) {
      expect(repetido(antes, { x: 104, y: 47, quando: 1000 + limite.ms - 1 }, limite)).toBe(true);
      expect(repetido(antes, { x: 104, y: 47, quando: 1000 + limite.ms }, limite)).toBe(false);
      expect(repetido(antes, { x: 100 + limite.px, y: 50, quando: 1001 }, limite)).toBe(false);
    }
  });

  it('o primeiro toque da partida vale', () => {
    expect(repetido({ x: 0, y: 0, quando: -Infinity }, { x: 0, y: 0, quando: 0 }, DUPLO)).toBe(false);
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

/** Dedo com desvio normal de 2 mm em x e em y, na menor tela. */
describe('acerto do toque', () => {
  const MESAS = 60;
  const TOQUES = 100;
  const DESVIO = (2 * 160) / 25.4;

  it.each(FORMACOES.map((f) => [f.nome, f] as const))('%s: 92%% ou mais pegam a peça certa, e 70%% dos que miram uma presa não pegam nada', (_, f) => {
    const s = mulberry32(99);
    const erro = () => Math.sqrt(-2 * Math.log(1 - s())) * Math.cos(2 * Math.PI * s()) * DESVIO;
    const e = encaixar(f, PEQUENO);
    const conta = { certa: 0, outra: 0, naPresa: 0, daPresa: 0 };
    for (let k = 0; k < MESAS; k++) {
      const { jogadas } = jogar(f, gerar(f, f.n / 2, s), VERSOES[0].jogador, s);
      const resta = mesaDepois(f, jogadas, Math.floor(s() * jogadas.length * 0.9));
      const soltas = livres(f, resta);
      const presas = [...resta.keys()].filter((i) => resta[i] && !soltas.includes(i));
      const perto = (i: number) => [e.caixas[i].x + e.w / 2 + erro(), e.caixas[i].y + e.h / 2 + erro()] as const;
      for (let v = 0; v < TOQUES; v++) {
        const alvo = soltas[Math.floor(s() * soltas.length)];
        const pega = escolher(f, e, resta, ...perto(alvo));
        if (pega === alvo) conta.certa++;
        else if (pega >= 0) conta.outra++;
        // Quem mira uma presa toca no pedaço dela que está à vista.
        const presa = presas[Math.floor(s() * presas.length)];
        if (presa === undefined || sob(f, e, resta, e.caixas[presa].x + e.w / 2, e.caixas[presa].y + e.h / 2) !== presa) continue;
        conta.naPresa++;
        if (escolher(f, e, resta, ...perto(presa)) >= 0) conta.daPresa++;
      }
    }
    const total = MESAS * TOQUES;
    expect(conta.certa / total).toBeGreaterThanOrEqual(0.92);
    // O resto quase todo não pega nada, e aí é só tocar de novo.
    expect(conta.outra / total).toBeLessThanOrEqual(0.06);
    // Destas, metade é o dedo caindo em cheio na vizinha. Com a folga do vazio seriam até 62%.
    expect(conta.daPresa / conta.naPresa).toBeLessThanOrEqual(0.3);
  });
});
