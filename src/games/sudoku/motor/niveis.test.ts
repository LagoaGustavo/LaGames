import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { avaliar, type Avaliacao } from './avaliador';
import { gerarGrade, tirarPistas } from './gerador';
import { contarPistas } from './geometria';
import { ALGORITMO, CRITERIOS, NIVEIS, serveParaONivel } from './niveis';
import { TECNICAS } from './tecnicas';

/** Uma avaliação de mentira, só com o que serveParaONivel olha. */
function avaliacao(resolvido: boolean, usos: Avaliacao['usos']): Avaliacao {
  return { resolvido, nivel: resolvido ? 1 : null, teto: null, passos: 0, pontos: 0, folga: 0, usos };
}

describe('os critérios', () => {
  it('ALGORITMO = 1 (subir quando o puzzle de uma semente mudar)', () => {
    expect(ALGORITMO).toBe(1);
  });

  it('5 níveis com nome', () => {
    expect(NIVEIS).toEqual([1, 2, 3, 4, 5]);
    expect(NIVEIS.map((n) => CRITERIOS[n].nome)).toEqual(['Fácil', 'Médio', 'Difícil', 'Especialista', 'Mestre']);
    for (const n of NIVEIS) expect(CRITERIOS[n].nivel).toBe(n);
  });

  it('permitidas = as técnicas até o nível, na ordem de tentativa', () => {
    for (const n of NIVEIS) {
      expect(CRITERIOS[n].permitidas).toEqual(TECNICAS.filter((t) => t.nivel <= n));
    }
    expect(CRITERIOS[5].permitidas).toEqual(TECNICAS);
    expect(CRITERIOS[1].permitidas.map((t) => t.id)).toEqual(['ultimoQueFalta', 'unicoEscondido', 'unicoNu']);
  });

  it('exigidas = as técnicas do próprio nível (nunca vazia)', () => {
    for (const n of NIVEIS) {
      const exigidas = CRITERIOS[n].exigidas;
      expect(exigidas.length).toBeGreaterThan(0);
      expect(exigidas).toEqual(TECNICAS.filter((t) => t.nivel === n).map((t) => t.id));
    }
    expect(CRITERIOS[2].exigidas).toEqual(['travadoNaCaixa', 'travadoNaLinha']);
  });

  it('só o Fácil tem alvo e faixa de pistas: os outros são mínimos', () => {
    expect(CRITERIOS[1].alvoDePistas).toBe(38);
    expect(CRITERIOS[1].faixaDePistas).toEqual([36, 40]);
    for (const n of NIVEIS.slice(1)) {
      expect(CRITERIOS[n].alvoDePistas).toBeUndefined();
      expect(CRITERIOS[n].faixaDePistas).toBeUndefined();
    }
  });
});

describe('serveParaONivel', () => {
  it('descarta o que não fechou', () => {
    for (const n of NIVEIS) expect(serveParaONivel(n, avaliacao(false, { unicoNu: 3 }), 30)).toBe(false);
  });

  it('exige ao menos uma técnica do nível', () => {
    expect(serveParaONivel(2, avaliacao(true, { unicoNu: 40 }), 25)).toBe(false);
    expect(serveParaONivel(2, avaliacao(true, { unicoNu: 40, travadoNaLinha: 1 }), 25)).toBe(true);
    expect(serveParaONivel(3, avaliacao(true, { travadoNaCaixa: 2 }), 25)).toBe(false);
    expect(serveParaONivel(3, avaliacao(true, { trioEscondido: 1 }), 25)).toBe(true);
    expect(serveParaONivel(4, avaliacao(true, { xyWing: 1 }), 25)).toBe(true);
    expect(serveParaONivel(5, avaliacao(true, { xyWing: 1 }), 25)).toBe(false);
    expect(serveParaONivel(5, avaliacao(true, { xyChain: 1 }), 25)).toBe(true);
  });

  it('Fácil: só de 36 a 40 pistas', () => {
    const facil = avaliacao(true, { unicoEscondido: 30 });
    expect(serveParaONivel(1, facil, 35)).toBe(false);
    expect(serveParaONivel(1, facil, 36)).toBe(true);
    expect(serveParaONivel(1, facil, 40)).toBe(true);
    expect(serveParaONivel(1, facil, 41)).toBe(false);
    expect(serveParaONivel(1, avaliacao(true, {}), 38)).toBe(false);
  });

  it('com uma avaliação de verdade: o mínimo que sai com únicos não serve para o Médio', () => {
    // Semente 7 com simetria: um mínimo que fecha só com os únicos (nível 1).
    const sorteio = mulberry32(7);
    const { pistas } = tirarPistas(gerarGrade(sorteio), sorteio, { simetria: true });
    const a = avaliar(pistas, { tecnicas: CRITERIOS[2].permitidas });
    expect(a.resolvido).toBe(true);
    expect(a.nivel).toBe(1);
    expect(serveParaONivel(2, a, contarPistas(pistas))).toBe(false);
  });
});
