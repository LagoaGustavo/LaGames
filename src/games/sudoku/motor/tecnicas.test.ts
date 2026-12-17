import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { aplicarPasso, avaliar } from './avaliador';
import { gerarGrade, tirarPistas } from './gerador';
import { UNIDADES, bit, lerGrade, textoDaGrade, type Grade } from './geometria';
import { resolver } from './solucoes';
import { TECNICAS, criarEstado, proximoPasso, type IdDaTecnica, type Passo } from './tecnicas';

const IDS = TECNICAS.map((t) => t.id);

/** As técnicas até `id`, inclusive ou não. */
function ate(id: IdDaTecnica, inclusive: boolean) {
  return TECNICAS.slice(0, IDS.indexOf(id) + (inclusive ? 1 : 0));
}

/** O passo não coloca número errado nem tira o candidato certo, e tira só o que havia. */
function confere(passo: Passo, candidatos: Uint16Array, solucao: Grade) {
  if (passo.colocar) expect(passo.colocar.digito).toBe(solucao[passo.colocar.celula]);
  for (const { celula, mascara } of passo.eliminar ?? []) {
    expect(mascara & bit(solucao[celula])).toBe(0);
    expect(mascara).not.toBe(0);
    expect(candidatos[celula] & mascara).toBe(mascara);
  }
}

/**
 * Um caso por técnica, tirado do NOSSO gerador (semente com uma semente só, como no jogo)
 * e congelado: a técnica é o teto do puzzle, ou seja, sem ela as anteriores travam.
 * `primeiro` é o primeiro passo dela na resolução, também congelado.
 */
const CASOS: { id: IdDaTecnica; semente: number; simetria: boolean; pistas: string; primeiro: Omit<Passo, 'tecnica' | 'nivel'> }[] = [
  {
    id: 'unicoEscondido',
    semente: 0,
    simetria: true,
    pistas: '..9.5..2675.6..........28.......72.33.7...5.92.83.......37..........1.6848..9.3..',
    primeiro: { colocar: { celula: 11, digito: 2 }, unidades: [18], base: [7, 23, 45], digitos: 2 },
  },
  {
    id: 'unicoNu',
    semente: 13,
    simetria: false,
    pistas: '4..........3.591..91.64...55....3..2....6..1...18.2....8.....5.....9....6572.....',
    primeiro: { colocar: { celula: 45, digito: 3 }, unidades: [5, 9, 21], base: [0, 9, 18, 27, 29, 36, 37, 47], digitos: 4 },
  },
  {
    id: 'travadoNaCaixa',
    semente: 21,
    simetria: false,
    pistas: '9.........8.1...724..........6.923...........378.5...1.3.81......9.....5.1.5....8',
    primeiro: { eliminar: [{ celula: 56, mascara: 64 }, { celula: 74, mascara: 64 }], unidades: [18, 11], base: [2, 20], digitos: 64 },
  },
  {
    id: 'travadoNaLinha',
    semente: 40,
    simetria: true,
    pistas: '...5.13..5.2...84..7..4.........569.4.......3.389.........7..2..23...7.4..62.8...',
    primeiro: { eliminar: [{ celula: 23, mascara: 32 }], unidades: [13, 19], base: [4, 13], digitos: 32 },
  },
  {
    id: 'parNu',
    semente: 9,
    simetria: false,
    pistas: '.....3.....1..7.965..29.........2.873.85....1..59...4....4...6..9.........73....5',
    primeiro: { eliminar: [{ celula: 23, mascara: 1 }], unidades: [14], base: [50, 59], digitos: 129 },
  },
  {
    id: 'parEscondido',
    semente: 59,
    simetria: false,
    pistas: '...6......69...8.4.8.....1.2.......15..3........4..76.....93.....57...297....6.5.',
    primeiro: { eliminar: [{ celula: 24, mascara: 6 }, { celula: 26, mascara: 70 }], unidades: [2], base: [24, 26], digitos: 48 },
  },
  {
    id: 'trioNu',
    semente: 490,
    simetria: true,
    pistas: '..1278..5......6.3....4..1....462..8.........2..537....4..5....1.5......9..1264..',
    primeiro: { eliminar: [{ celula: 34, mascara: 256 }, { celula: 43, mascara: 32 }], unidades: [23], base: [44, 52, 53], digitos: 296 },
  },
  {
    id: 'trioEscondido',
    semente: 2607,
    simetria: false,
    pistas: '...7.3....4.....91..8.5...7.9..6.1.........6..7....8.26..9...7.2..3..........15..',
    primeiro: {
      eliminar: [{ celula: 4, mascara: 8 }, { celula: 40, mascara: 138 }, { celula: 49, mascara: 8 }],
      unidades: [13],
      base: [4, 40, 49],
      digitos: 261,
    },
  },
  {
    id: 'xWing',
    semente: 1112,
    simetria: true,
    pistas: '.8..3...22.4..19.67...........52.....21.8.75.....17...........81.83..6.93...6..2.',
    primeiro: {
      eliminar: [{ celula: 46, mascara: 16 }, { celula: 55, mascara: 16 }, { celula: 73, mascara: 16 }],
      unidades: [1, 7, 10, 13],
      base: [10, 13, 64, 67],
      digitos: 16,
    },
  },
  {
    id: 'swordfish',
    semente: 4369,
    simetria: false,
    pistas: '53...6....6......8.7.238....1.57..........3.......297.754.....1....6.4.....8....9',
    primeiro: {
      eliminar: [{ celula: 3, mascara: 256 }, { celula: 18, mascara: 256 }, { celula: 41, mascara: 256 }, { celula: 63, mascara: 256 }],
      unidades: [1, 3, 6, 9, 12, 14],
      base: [9, 12, 27, 32, 57, 59],
      digitos: 256,
    },
  },
  {
    id: 'xyWing',
    semente: 100,
    simetria: true,
    pistas: '.5.82..674.2......8..7.....9.1.8.....8.....2.....3.4.1.....5..2......1.332..96.7.',
    primeiro: { eliminar: [{ celula: 64, mascara: 8 }], unidades: [3, 16], base: [34, 28, 70], digitos: 28 },
  },
  {
    id: 'xyzWing',
    semente: 20,
    simetria: true,
    pistas: '...5...9..7.....38..27..1...3.2.8.4..5.....8..6.9.4.7...8..36..42.....1..9...7...',
    primeiro: { eliminar: [{ celula: 69, mascara: 64 }], unidades: [7, 17], base: [71, 62, 65], digitos: 324 },
  },
  {
    id: 'retanguloUnico',
    semente: 136,
    simetria: true,
    pistas: '..29....7.87.2.........128.41.3........7.8........4.35.981.........4.19.2....76..',
    primeiro: { eliminar: [{ celula: 17, mascara: 33 }], unidades: [1, 4, 16, 17], base: [16, 43, 44], digitos: 33 },
  },
  {
    id: 'coloracaoSimples',
    semente: 5,
    simetria: false,
    pistas: '.4.32....68.5.......5.4........6.72.3....1..9.6.9.5.1........9..9....184.16...5..',
    primeiro: { eliminar: [{ celula: 26, mascara: 2 }], unidades: [6, 10, 26], base: [19, 55, 60, 80], digitos: 2 },
  },
  {
    id: 'xChain',
    semente: 37,
    simetria: false,
    pistas: '........3.1.7..2..9....8....5...4..1.8.....95....69...2...4.7.....1..3.98....3.5.',
    primeiro: { eliminar: [{ celula: 76, mascara: 2 }], unidades: [3, 17, 23], base: [31, 34, 53, 80], digitos: 2 },
  },
  {
    id: 'xyChain',
    semente: 1,
    simetria: false,
    pistas: '2..6...718......4..39........1..432..7...3...39...7..67..............53....91....',
    primeiro: {
      eliminar: [{ celula: 38, mascara: 128 }, { celula: 47, mascara: 128 }, { celula: 55, mascara: 128 }],
      unidades: [0, 10, 11],
      base: [28, 1, 2, 56],
      digitos: 152,
    },
  },
];

describe('TECNICAS', () => {
  it('a ordem de tentativa: por nível e fixa dentro dele', () => {
    expect(IDS).toEqual([
      'ultimoQueFalta',
      'unicoEscondido',
      'unicoNu',
      'travadoNaCaixa',
      'travadoNaLinha',
      'parNu',
      'parEscondido',
      'trioNu',
      'trioEscondido',
      'xWing',
      'swordfish',
      'xyWing',
      'xyzWing',
      'retanguloUnico',
      'coloracaoSimples',
      'xChain',
      'xyChain',
    ]);
    const niveis = TECNICAS.map((t) => t.nivel);
    expect(niveis).toEqual([...niveis].sort((a, b) => a - b));
    expect(new Set(niveis)).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it('cada técnica tem um caso congelado (menos o último que falta, que nunca é o único caminho)', () => {
    expect(CASOS.map((c) => c.id)).toEqual(IDS.slice(1));
  });
});

describe('criarEstado', () => {
  it('candidatos = o que nenhum vizinho usa; a grade não muda', () => {
    const grade = lerGrade(CASOS[0].pistas);
    const antes = textoDaGrade(grade);
    const estado = criarEstado(grade);
    expect(textoDaGrade(grade)).toBe(antes);
    expect(estado.vazias).toBe(81 - grade.filter((v) => v).length);
    // célula 0: a linha 0 tem 9, 5, 2 e 6; a coluna 0, 7, 3, 2 e 4; a caixa 0, 9, 7 e 5
    expect(estado.candidatos[0]).toBe(bit(1) | bit(8));
    expect(estado.candidatos[2]).toBe(0); // cheia
    estado.valores[0] = 1;
    expect(grade[0]).toBe(0); // cópia, não a mesma grade
  });
});

describe('ultimoQueFalta', () => {
  const solucao = gerarGrade(mulberry32(7));
  const ultimo = TECNICAS[0];

  it('a unidade com uma só vazia recebe o número que falta', () => {
    const grade = Int8Array.from(solucao);
    grade[40] = 0;
    expect(ultimo.buscar(criarEstado(grade))).toEqual({
      tecnica: 'ultimoQueFalta',
      nivel: 1,
      colocar: { celula: 40, digito: solucao[40] },
      unidades: [4],
      base: UNIDADES[4].filter((i) => i !== 40),
      digitos: bit(solucao[40]),
    });
  });

  it('nenhuma unidade com uma só vazia: nada', () => {
    const grade = Int8Array.from(solucao);
    for (const i of [0, 1, 9, 10]) grade[i] = 0;
    expect(ultimo.buscar(criarEstado(grade))).toBeNull();
    // mas o único escondido (e o nu) ainda acham
    expect(proximoPasso(criarEstado(grade))?.tecnica).toBe('unicoEscondido');
  });
});

describe('um caso por técnica, do nosso gerador', () => {
  it('os casos saem mesmo do nosso gerador (semente congelada)', () => {
    for (const caso of CASOS) {
      const sorteio = mulberry32(caso.semente);
      const { pistas } = tirarPistas(gerarGrade(sorteio), sorteio, { simetria: caso.simetria });
      expect(textoDaGrade(pistas)).toBe(caso.pistas);
    }
  });

  for (const caso of CASOS) {
    it(`${caso.id}: necessária, suficiente e com o primeiro passo congelado`, () => {
      const pistas = lerGrade(caso.pistas);
      const solucao = resolver(pistas) as Grade;
      const t = TECNICAS[IDS.indexOf(caso.id)];

      // sem ela, as anteriores travam
      expect(avaliar(pistas, { tecnicas: ate(caso.id, false) }).resolvido).toBe(false);

      // com ela, fecha; ela é o teto; todo passo confere com a solução
      const passos: Passo[] = [];
      const r = avaliar(pistas, {
        tecnicas: ate(caso.id, true),
        aoPassar: (passo, estado) => {
          confere(passo, estado.candidatos, solucao);
          passos.push(passo);
        },
      });
      expect(r.resolvido).toBe(true);
      expect(r.teto).toBe(caso.id);
      expect(r.nivel).toBe(t.nivel);
      expect(passos.find((p) => p.tecnica === caso.id)).toEqual({ tecnica: caso.id, nivel: t.nivel, ...caso.primeiro });

      // com todas as técnicas, o resultado é o mesmo (as de depois nunca foram precisas)
      expect(avaliar(pistas).teto).toBe(caso.id);
    });
  }
});

describe('coloracaoSimples', () => {
  /**
   * Montado à mão, só com o número 1 importando (o 2 está em todas as vazias e não liga nada).
   * Grupo de 2 células (0 e 8, linha 0): pequeno demais, fica de fora, mas já foi pintado.
   * Grupo de 4: 36 =linha 4= 41 =coluna 5= 68 =linha 7= 63, com 36 e 63 de cores opostas.
   * A célula 0 enxerga 36 e 63 (coluna 0): o 1 sai dela, mesmo pintada no grupo anterior.
   */
  it('a armadilha vale também para célula já pintada noutro grupo', () => {
    const estado = criarEstado(new Int8Array(81));
    estado.candidatos.fill(bit(2));
    for (const i of [0, 8, 36, 41, 68, 63]) estado.candidatos[i] |= bit(1);
    expect(TECNICAS[IDS.indexOf('coloracaoSimples')].buscar(estado)).toEqual({
      tecnica: 'coloracaoSimples',
      nivel: 5,
      eliminar: [{ celula: 0, mascara: bit(1) }],
      unidades: [4, 7, 14],
      base: [36, 41, 68, 63],
      digitos: bit(1),
    });
  });
});

describe('buscar e proximoPasso', () => {
  it('buscar não muda o estado', () => {
    const caso = CASOS.find((c) => c.id === 'xyChain')!;
    const estado = criarEstado(lerGrade(caso.pistas));
    // avança até o ponto em que só o XY-Chain anda
    for (let passo = proximoPasso(estado); passo && passo.tecnica !== 'xyChain'; passo = proximoPasso(estado)) {
      aplicarPasso(estado, passo);
    }
    const valores = Int8Array.from(estado.valores);
    const candidatos = Uint16Array.from(estado.candidatos);
    const vazias = estado.vazias;
    for (const t of TECNICAS) t.buscar(estado);
    expect(estado.valores).toEqual(valores);
    expect(estado.candidatos).toEqual(candidatos);
    expect(estado.vazias).toBe(vazias);
    expect(proximoPasso(estado)?.tecnica).toBe('xyChain');
  });

  it('a primeira técnica da lista que avança; a ordem da lista manda', () => {
    const estado = criarEstado(lerGrade(CASOS[0].pistas));
    expect(proximoPasso(estado)?.tecnica).toBe('unicoEscondido');
    const deTrasParaFrente = [...TECNICAS].reverse();
    expect(proximoPasso(estado, deTrasParaFrente)?.nivel).toBeGreaterThan(1);
    expect(proximoPasso(estado, [])).toBeNull();
  });

  it('grade cheia: nenhuma técnica acha nada', () => {
    const estado = criarEstado(gerarGrade(mulberry32(3)));
    for (const t of TECNICAS) expect(t.buscar(estado)).toBeNull();
    expect(proximoPasso(estado)).toBeNull();
  });
});
