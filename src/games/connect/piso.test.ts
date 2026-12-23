/** O desenho do piso: as trincas casam entre casas vizinhas, e cada parte aparece quando deve. */
import { describe, expect, it } from 'vitest';
import type { Caminho, Fase } from './motor/geometria';
import {
  atrasoDoBrilho,
  atrasoDoRejunte,
  casaDoPonto,
  casaPelaTecla,
  chaveDaCasa,
  mapaDoPiso,
  pontoNoPiso,
  quadroDe,
  svgDaCasa,
  svgDaDica,
  svgDaPeca,
  svgDoAlvo,
  svgDoBrilho,
  svgDoPiso,
  svgDoPisoPronto,
  textoDaCasa,
  voltaDas,
  type MarcasDaDica,
} from './piso';

const FASE: Fase = { n: 5, pares: [[0, 9], [20, 24]] };
const TELHA: Caminho = [0, 1, 2, 3, 4, 9];
const quantos = (svg: string, trecho: string) => svg.split(trecho).length - 1;

/** Os pontos dos cacos de uma casa, como "x y". */
function pontosDe(n: number, i: number, caminhos: readonly Caminho[], fase = FASE): string[] {
  const svg = svgDaCasa(n, i, mapaDoPiso(fase, caminhos)[i]);
  return [...svg.matchAll(/class="cn-p-caco"[^>]* d="M([^"]+)Z"/g)].flatMap((m) => m[1].split('L'));
}

describe('o que há em cada casa', () => {
  it('peças soltas, casas vazias e caminho pela metade', () => {
    const mapa = mapaDoPiso(FASE, [[0, 1, 6], []]);
    expect(mapa[0]).toEqual({ cor: 0, lados: 2, peca: true, ligado: false, simbolo: false });
    expect(mapa[1]).toEqual({ cor: 0, lados: 8 + 4, peca: false, ligado: false, simbolo: false });
    expect(mapa[6]).toEqual({ cor: 0, lados: 1, peca: false, ligado: false, simbolo: false });
    expect(mapa[9]).toEqual({ cor: 0, lados: 0, peca: true, ligado: false, simbolo: false });
    expect(mapa[12]).toBeNull();
  });

  it('o par ligado ganha símbolos leves no meio, nunca encostados na peça final', () => {
    const mapa = mapaDoPiso(FASE, [TELHA, []]);
    expect(TELHA.map((i) => mapa[i]!.simbolo)).toEqual([false, false, true, false, false, false]);
    expect(TELHA.every((i) => mapa[i]!.ligado)).toBe(true);
    expect(mapa[20]!.ligado).toBe(false);
  });

  it('a chave muda com tudo o que muda o desenho', () => {
    const casa = { cor: 1, lados: 5, peca: false, ligado: false, simbolo: false };
    const variacoes = [null, casa, { ...casa, cor: 2 }, { ...casa, lados: 4 }, { ...casa, peca: true }, { ...casa, ligado: true }, { ...casa, simbolo: true }];
    expect(new Set(variacoes.map(chaveDaCasa)).size).toBe(variacoes.length);
  });
});

describe('os cacos', () => {
  it('a trinca continua na casa seguinte, na horizontal e na vertical', () => {
    // No meio da divisa, a trinca das duas casas está na mesma altura.
    for (const [caminho, a, b, eixo] of [
      [TELHA, 1, 2, 1],
      [TELHA, 2, 3, 1],
      [[0, 5, 10, 15], 5, 10, 0],
    ] as const) {
      const outro = (p: string) => Number(p.split(' ')[1 - eixo]);
      const divisa = eixo === 1 ? (b % 5) * 100 : Math.floor(b / 5) * 100;
      const naDivisa = (i: number) =>
        pontosDe(5, i, [caminho, []])
          .filter((p) => Math.abs(outro(p) - divisa) < 1)
          .map((p) => Number(p.split(' ')[eixo]))
          .filter((v) => v % 100 >= 30 && v % 100 <= 70);
      expect(naDivisa(a).length).toBeGreaterThan(0);
      expect(new Set(naDivisa(a))).toEqual(new Set(naDivisa(b)));
    }
  });

  it('uma casa de caminho tem 3 ou 4 cacos; a peça é inteira e leva o símbolo', () => {
    const mapa = mapaDoPiso(FASE, [TELHA, []]);
    const quantidades = new Set<number>();
    for (let i = 0; i < 81; i++) quantidades.add(quantos(svgDaCasa(9, i, mapa[1]), 'cn-p-caco'));
    expect([...quantidades].sort()).toEqual([3, 4]);
    const peca = svgDaCasa(5, 0, mapa[0]);
    expect(quantos(peca, 'cn-p-caco')).toBe(0);
    expect(quantos(peca, 'cn-p-friso')).toBe(1);
    expect(svgDaPeca(3)).toContain('var(--t3)');
  });

  it('o contorno fica só nos lados sem continuação', () => {
    const lados = (i: number) => {
      const svg = svgDaCasa(5, i, mapaDoPiso(FASE, [TELHA, []])[i]);
      return quantos(/cn-p-borda[^>]* d="([^"]+)"/.exec(svg)![1], 'M');
    };
    expect(lados(2)).toBe(2); // reto: em cima e embaixo
    expect(lados(4)).toBe(3); // curva: dois lados e o canto cortado
    expect(lados(20)).toBe(8); // peça solta: quatro lados e quatro cantos
  });

  it('casa vazia não desenha nada', () => {
    expect(svgDaCasa(5, 12, null)).toBe('');
  });
});

describe('o piso inteiro', () => {
  it('tem as cinco partes, na ordem que o Tabuleiro espera', () => {
    const svg = svgDoPiso(FASE, [TELHA, []], [12, 13]);
    expect(quantos(svg, 'class="cn-p-casa')).toBe(25);
    expect(quantos(svg, 'cn-p-casa--falta')).toBe(2);
    expect(quantos(svg, 'cn-p-rejunte')).toBe(25);
    expect(quantos(svg, '<g class="cn-p-c">')).toBe(25);
    expect(svg.indexOf('cn-p-casa')).toBeLessThan(svg.indexOf('cn-p-rejunte'));
    expect(svg.indexOf('cn-p-rejunte')).toBeLessThan(svg.indexOf('cn-p-c"'));
    expect(svg.endsWith('<g></g><g></g>')).toBe(true);
    expect(quadroDe(5)).toBe('-6 -6 512 512');
  });

  it('a miniatura tem o mesmo desenho, com poucas peças', () => {
    const solucao: Caminho[] = [TELHA, [20, 15, 10, 5, 6, 7, 8, 13, 12, 11, 16, 21, 22, 17, 18, 14, 19, 24]];
    const n = 5;
    const mapa = mapaDoPiso({ n, pares: [[0, 9], [20, 24]] }, solucao);
    const pronto = svgDoPisoPronto(n, solucao);
    const contornoDosCacos = (svg: string) => [...svg.matchAll(/fill="var\(--[abc]\d\)" d="([^"]+)"/g)].flatMap((m) => m[1].match(/M[^M]+/g)!).sort();
    expect(contornoDosCacos(pronto)).toEqual(contornoDosCacos(mapa.map((casa, i) => svgDaCasa(n, i, casa)).join('')));
    expect(quantos(pronto, '<')).toBeLessThan(35);
  });
});

describe('as marcas', () => {
  const dica = (d: Partial<MarcasDaDica>): MarcasDaDica => ({ olhar: [], trecho: [], apoio: [], bloqueios: [], cor: 0, tipo: 'passo', ...d });

  it('a volta de uma casa, de um bloco e de casas separadas', () => {
    expect(voltaDas(5, [6])).toBe('M100 100L200 100L200 200L100 200Z');
    // Um bloco tem uma volta só, sem linha entre as casas.
    const bloco = voltaDas(5, [0, 1]);
    expect(quantos(bloco, 'M')).toBe(1);
    expect(quantos(bloco, 'L') + 1).toBe(6);
    expect(quantos(voltaDas(5, [0, 4]), 'M')).toBe(2);
    // As casas 4 e 5 são seguidas no número, mas ficam em bordas opostas.
    expect(quantos(voltaDas(5, [4, 5]), 'M')).toBe(2);
    // Um anel tem a volta de fora e a de dentro.
    expect(quantos(voltaDas(5, [0, 1, 2, 5, 7, 10, 11, 12]), 'M')).toBe(2);
    // Duas casas que só se tocam num canto: os 8 lados aparecem.
    const canto = voltaDas(5, [0, 6]);
    expect(quantos(canto, 'M') + quantos(canto, 'L')).toBe(8);
    expect(voltaDas(5, [])).toBe('');
  });

  it('o trecho passa pelo meio das casas; o × fica no meio da divisa', () => {
    const svg = svgDaDica(5, dica({ trecho: [0, 1, 6], bloqueios: [[6, 7]] }));
    expect(svg).toContain('d="M50.0 50.0L150.0 50.0L150.0 150.0"');
    expect(svg).toContain('M185.0 135.0L215.0 165.0M215.0 135.0L185.0 165.0');
  });

  it('cada marca tem a sua base, para aparecer em qualquer cor', () => {
    const svg = svgDaDica(5, dica({ olhar: [0], trecho: [0, 1], apoio: [[2, 3]], bloqueios: [[6, 7]] }));
    for (const tipo of ['olhar', 'trecho', 'apoio', 'bloqueio']) expect(quantos(svg, `cn-p-marca--${tipo}`)).toBe(2);
    expect(quantos(svg, 'cn-p-marca--base')).toBe(4);
    expect(svgDaDica(5, dica({}))).toBe('');
  });

  it('o pedaço errado ganha contorno, sem a primeira casa, que está certa', () => {
    const svg = svgDaDica(5, dica({ tipo: 'erro', olhar: [0, 1, 2], trecho: [0, 1, 2] }));
    expect(svg).toContain(voltaDas(5, [1, 2]));
    expect(svg).not.toContain('cn-p-marca--olhar');
    expect(svg).not.toContain('cn-p-marca--trecho');
    // Antes do último degrau só há onde olhar.
    expect(svgDaDica(5, dica({ tipo: 'erro', olhar: [0, 1, 2] }))).toContain('cn-p-marca--olhar');
  });

  it('a moldura do destino fica em volta da casa', () => {
    expect(svgDoAlvo(5, 7)).toContain('x="201" y="101"');
  });
});

describe('a festa cabe em 1,6 s', () => {
  it('o rejunte sai da última casa e a onda vem depois, na diagonal', () => {
    expect(atrasoDoRejunte(9, 40, 40)).toBe(0);
    expect(atrasoDoRejunte(9, 0, 80)).toBe(16 * 42);
    expect(atrasoDoBrilho(5, 0)).toBe(520);
    for (const n of [5, 6, 7, 8, 9]) {
      expect(atrasoDoRejunte(n, 0, n * n - 1) + 300).toBeLessThanOrEqual(1600);
      expect(atrasoDoBrilho(n, n * n - 1) + 420).toBeLessThanOrEqual(1600);
      expect(quantos(svgDoBrilho(n), '<rect')).toBe(n * n);
    }
  });
});

describe('da tela para as casas', () => {
  const quadro = { left: 20, top: 100, width: 256 }; // 5×5: 0,5 px por unidade

  it('desconta a posição do quadro e a margem', () => {
    expect(pontoNoPiso(5, quadro, 23, 103)).toEqual([0, 0]);
    expect(pontoNoPiso(5, quadro, 20 + 3 + 125, 100 + 3 + 75)).toEqual([2.5, 1.5]);
  });

  it('na margem, vale a casa mais perto', () => {
    expect(casaDoPonto(5, 2.5, 1.5)).toBe(7);
    expect(casaDoPonto(5, -0.05, 5.05)).toBe(20);
    expect(casaDoPonto(5, 5.05, -0.05)).toBe(4);
  });

  it('as setas andam e param na borda', () => {
    const ir = (i: number, ...teclas: string[]) => teclas.reduce((em, tecla) => casaPelaTecla(5, em, tecla)!, i);
    expect(ir(12, 'ArrowUp', 'ArrowLeft')).toBe(6);
    expect(ir(12, 'ArrowDown', 'ArrowRight')).toBe(18);
    expect(ir(4, 'ArrowRight', 'ArrowUp')).toBe(4);
    expect(ir(20, 'ArrowLeft', 'ArrowDown')).toBe(20);
    expect(ir(12, 'Home')).toBe(10);
    expect(ir(12, 'End')).toBe(14);
    expect(casaPelaTecla(5, 12, 'a')).toBeNull();
  });
});

describe('em palavras', () => {
  it('diz a posição, a cor com o símbolo e o que há ali', () => {
    const mapa = mapaDoPiso(FASE, [TELHA, [20, 21]]);
    expect(textoDaCasa(5, 12, mapa[12])).toBe('linha 3, coluna 3: vazia');
    expect(textoDaCasa(5, 21, mapa[21])).toBe('linha 5, coluna 2: Anil (quadrado), caminho');
    expect(textoDaCasa(5, 20, mapa[20])).toBe('linha 5, coluna 1: Anil (quadrado), peça');
    expect(textoDaCasa(5, 9, mapa[9])).toBe('linha 2, coluna 5: Telha (bola), peça, par ligado');
  });
});
