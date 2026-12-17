import { describe, expect, it } from 'vitest';
import { calibrar, linhasDaMedicao, resumirTempos, sementeDaBancada, textoDaBancada, type Medicao } from './bancada';

describe('resumirTempos', () => {
  it('sem medidas, nada', () => {
    expect(resumirTempos([])).toBeNull();
  });

  it('média, p90, p99 e máximo pelo posto mais próximo', () => {
    const ms = Array.from({ length: 100 }, (_, i) => 100 - i); // 100..1, fora de ordem
    expect(resumirTempos(ms)).toEqual({ n: 100, media: 50.5, p90: 90, p99: 99, maximo: 100 });
  });

  it('com 30 medidas, o p99 é o máximo', () => {
    const ms = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(resumirTempos(ms)).toMatchObject({ p90: 27, p99: 30, maximo: 30 });
  });

  it('uma medida só', () => {
    expect(resumirTempos([7])).toEqual({ n: 1, media: 7, p90: 7, p99: 7, maximo: 7 });
  });
});

describe('sementeDaBancada', () => {
  it('fixa e diferente por nível e por busca', () => {
    expect(sementeDaBancada(3, 0)).toBe(sementeDaBancada(3, 0));
    expect(sementeDaBancada(3, 0)).not.toBe(sementeDaBancada(3, 1));
    expect(sementeDaBancada(3, 0)).not.toBe(sementeDaBancada(4, 0));
  });
});

describe('calibrar', () => {
  it('mede o laço fixo com o relógio dado', () => {
    let t = 0;
    expect(calibrar(() => (t += 10))).toBe(10);
  });
});

describe('texto da Bancada', () => {
  const medicao: Medicao = {
    lugar: 'worker',
    rodouEm: 'worker',
    porNivel: { 1: [0.2, 0.4], 3: [20, 40, 120] },
    calibracao: { antes: 10, depois: 12 },
  };

  it('uma linha por nível medido, com a calibração', () => {
    expect(linhasDaMedicao(medicao)).toEqual([
      'No Worker — ms: média / p90 / p99 / máximo',
      'Calibração: 10 antes, 12 depois (+20%)',
      'Fácil (2): 0.3 / 0.4 / 0.4 / 0.4',
      'Difícil (3): 60 / 120 / 120 / 120',
    ]);
  });

  it('diz quando o Worker falhou e rodou na tela', () => {
    expect(linhasDaMedicao({ ...medicao, rodouEm: 'tela' })[0]).toContain('falhou');
    expect(linhasDaMedicao({ ...medicao, lugar: 'tela', rodouEm: 'tela', calibracao: { antes: 0, depois: 0 } }).slice(0, 2)).toEqual([
      'Na tela (plano B) — ms: média / p90 / p99 / máximo',
      'Calibração: 0.0 antes, 0.0 depois (+0%)',
    ]);
  });

  it('junta o cabeçalho e as medições', () => {
    const texto = textoDaBancada(['Aparelho X'], [medicao]);
    expect(texto.split('\n').slice(0, 3)).toEqual(['Aparelho X', '', 'No Worker — ms: média / p90 / p99 / máximo']);
  });
});
