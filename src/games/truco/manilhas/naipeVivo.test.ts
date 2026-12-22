import { describe, expect, it } from 'vitest';
import { AFASTAMENTO, BRASAS, LINGUAS, planejarAfastamento } from './naipeVivo';
import type { ForcaDaManilha, Leque } from './roteiro';

/** O leque do design [7] num celular de `tela` px: carta de 104 (360) ou 84 (320), 1,1×, passo 0,62. */
function leque(tela: 320 | 360, cartas = 3): Leque {
  const w = (tela === 360 ? 104 : 84) * 1.1;
  const passo = 0.62 * w;
  const x0 = (tela - (w + (cartas - 1) * passo)) / 2;
  return { centros: Array.from({ length: cartas }, (_, j) => x0 + w / 2 + j * passo), largura: w, escala: 1.1, larguraDoPalco: tela };
}

const QUE_VEM_PARA_A_FRENTE: readonly ForcaDaManilha[] = [2, 3, 4];

describe('as vizinhas abrem espaço', () => {
  it('a da direita sai de baixo da manilha por inteiro (o índice dela fica à vista)', () => {
    for (const tela of [320, 360] as const) {
      const l = leque(tela);
      for (const forca of QUE_VEM_PARA_A_FRENTE) {
        for (const i of [0, 1]) {
          const dx = planejarAfastamento(forca, i, l);
          const { segura, vizinho } = AFASTAMENTO[forca];
          const direitaDaManilha = l.centros[i]! + dx[i]! + (l.largura / 2) * segura;
          const esquerdaDaVizinha = l.centros[i + 1]! + dx[i + 1]! - (l.largura / 2) * vizinho;
          expect(esquerdaDaVizinha, `${tela} px, força ${forca}, carta ${i}`).toBeGreaterThan(direitaDaManilha);
        }
      }
    }
  });

  it('as da esquerda vão para a esquerda, a da direita para a direita', () => {
    const l = leque(360);
    for (const forca of QUE_VEM_PARA_A_FRENTE) {
      const [a, b, c] = planejarAfastamento(forca, 1, l);
      expect(a).toBeLessThan(b!);
      expect(c).toBeGreaterThan(b!);
      const [x, y, z] = planejarAfastamento(forca, 2, l);
      expect(x).toBeLessThan(z!);
      expect(y).toBeLessThan(z!);
    }
  });

  it('nenhuma carta sai do palco (folga de 6 px), em 320 e 360', () => {
    for (const tela of [320, 360] as const) {
      for (const cartas of [1, 2, 3]) {
        const l = leque(tela, cartas);
        for (const forca of QUE_VEM_PARA_A_FRENTE) {
          for (let i = 0; i < cartas; i++) {
            const dx = planejarAfastamento(forca, i, l);
            l.centros.forEach((x, j) => {
              const meia = (l.largura / 2) * (j === i ? AFASTAMENTO[forca].segura : AFASTAMENTO[forca].vizinho);
              expect(x + dx[j]! - meia).toBeGreaterThanOrEqual(6 - 1e-9);
              expect(x + dx[j]! + meia).toBeLessThanOrEqual(tela - 6 + 1e-9);
            });
          }
        }
      }
    }
  });

  it('o leque encostado numa borda é empurrado de volta para dentro', () => {
    const l = leque(360);
    const naDireita: Leque = { ...l, centros: l.centros.map((x) => x + 110) };
    const dx = planejarAfastamento(4, 1, naDireita);
    expect(naDireita.centros[2]! + dx[2]! + (l.largura / 2) * AFASTAMENTO[4].vizinho).toBeCloseTo(360 - 6);
    const naEsquerda: Leque = { ...l, centros: l.centros.map((x) => x - 110) };
    const de = planejarAfastamento(4, 1, naEsquerda);
    expect(naEsquerda.centros[0]! + de[0]! - (l.largura / 2) * AFASTAMENTO[4].vizinho).toBeCloseTo(6);
  });

  it('igual ao protótipo aprovado (mão de 3 em 360 px, zap no meio)', () => {
    // Números do protótipo (prototipos/truco/manilhas/naipe-vivo.tsx, planejar): afastamento de
    // 0,38w + 0,09w + 3 − 0,04w com w = 114,4.
    const l = leque(360);
    const w = 114.4;
    const afasta = (1 - 0.62) * w + (0.18 * w) / 2 + 3 - (0.08 * w) / 2;
    const esperado = [-0.3 * afasta - 0.55 * afasta, -0.3 * afasta, -0.3 * afasta + afasta];
    planejarAfastamento(4, 1, l).forEach((v, j) => expect(v).toBeCloseTo(esperado[j]!, 6));
  });

  it('a pica-fumo não vem para a frente; as outras sim, e voltam antes de o PA acabar', () => {
    expect(AFASTAMENTO[1].frente).toBe(false);
    for (const forca of QUE_VEM_PARA_A_FRENTE) {
      expect(AFASTAMENTO[forca].frente).toBe(true);
      expect(AFASTAMENTO[forca].volta).toBeLessThan(1);
    }
  });
});

describe('o fogo do zap', () => {
  it('15 línguas: 7 em cima e 4 de cada lado, espelhadas', () => {
    expect(LINGUAS).toHaveLength(15);
    expect(LINGUAS.filter((l) => l.y === 5)).toHaveLength(7);
    const esquerda = LINGUAS.filter((l) => l.x === 4);
    const direita = LINGUAS.filter((l) => l.x === 96);
    expect(esquerda).toHaveLength(4);
    expect(direita.map((l) => [l.y, l.h, -l.r])).toEqual(esquerda.map((l) => [l.y, l.h, l.r]));
  });

  it('nada pisca acima de 2 Hz: cada laço leva pelo menos meio segundo', () => {
    for (const l of LINGUAS) {
      expect(l.d).toBeGreaterThanOrEqual(0.5);
      expect(l.atraso).toBeLessThanOrEqual(0);
    }
    for (const b of BRASAS) {
      expect(b.d).toBeGreaterThanOrEqual(0.5);
      expect(b.atraso).toBeLessThanOrEqual(0);
      expect(b.x).toBeGreaterThan(0);
      expect(b.x).toBeLessThan(100);
    }
  });

  it('9 brasas no laço (bem abaixo do teto de 30 partículas), 3 delas vermelhas', () => {
    expect(BRASAS).toHaveLength(9);
    expect(BRASAS.filter((b) => b.rubra)).toHaveLength(3);
  });
});
