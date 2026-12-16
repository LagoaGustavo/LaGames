import { describe, expect, it } from 'vitest';
import { MEDIDAS_VAZIAS, anotarEstado, anotarIdaEVolta, calcularAjuste, type MedidasDoRelogio } from './relogio';

/** Simula mensagens de um servidor adiantado `ajuste` ms, com os atrasos de rede dados. */
function receber(medidas: MedidasDoRelogio, ajuste: number, atrasos: number[], inicio = 1_000_000): MedidasDoRelogio {
  let local = inicio;
  for (const atraso of atrasos) {
    local += 1_000; // uma mensagem por segundo
    medidas = anotarEstado(medidas, local + ajuste, local + atraso);
  }
  return medidas;
}

describe('ajuste do relógio', () => {
  it('começa em 0', () => {
    expect(calcularAjuste(MEDIDAS_VAZIAS)).toBe(0);
  });

  it('usa a mensagem que chegou mais rápido e soma metade da menor ida e volta', () => {
    let medidas = receber(MEDIDAS_VAZIAS, 5_000, [80, 45, 300, 60]);
    medidas = anotarIdaEVolta(anotarIdaEVolta(medidas, 120), 90);
    // Piso: 5000 − 45 = 4955; + 90/2 = 5000.
    expect(calcularAjuste(medidas)).toBe(5_000);
  });

  it('fica bem abaixo de 100 ms de erro numa rede com ruído', () => {
    // Servidor atrasado 2,3 s; ida de 30 a 150 ms, volta parecida.
    let medidas = MEDIDAS_VAZIAS;
    const atrasos = [30, 150, 70, 120, 40, 90, 60, 140];
    medidas = receber(medidas, -2_300, atrasos);
    medidas = anotarIdaEVolta(medidas, 70);
    expect(Math.abs(calcularAjuste(medidas) - -2_300)).toBeLessThan(20);
  });

  it('não pula para trás quando chega uma mensagem atrasada (app voltando do fundo)', () => {
    let medidas = anotarIdaEVolta(receber(MEDIDAS_VAZIAS, 1_000, [40, 50, 45]), 80);
    const antes = calcularAjuste(medidas);
    medidas = anotarEstado(medidas, 1_000_000 + 1_000, 1_005_000 + 4_000); // 4 s de atraso
    expect(calcularAjuste(medidas)).toBe(antes);
  });

  it('esquece amostras velhas (o relógio do celular escorrega)', () => {
    let medidas = receber(MEDIDAS_VAZIAS, 1_000, [10]);
    medidas = receber(medidas, 1_500, [50], 1_000_000 + 6 * 60_000);
    expect(calcularAjuste(medidas)).toBe(1_450);
  });

  it('medido do zero na rede nova, não mistura piso da rede rápida com a ida e volta da lenta', () => {
    // Wi-Fi (ida de ~15 ms), depois 4G (ida de ~120 ms). O cliente recomeça as medidas a cada conexão.
    const wifi = anotarIdaEVolta(receber(MEDIDAS_VAZIAS, 700, [15, 18, 16]), 30);
    const misturado = [240, 250, 245, 260, 255].reduce(anotarIdaEVolta, wifi); // as do Wi-Fi saíram
    const so4g = anotarIdaEVolta(anotarIdaEVolta(receber(MEDIDAS_VAZIAS, 700, [125, 160, 120]), 240), 250);
    expect(Math.abs(calcularAjuste(so4g) - 700)).toBeLessThan(10);
    // Misturando, o relógio adiantaria ~100 ms (ver o motivo em cliente.ts).
    expect(calcularAjuste(misturado) - 700).toBeGreaterThan(90);
  });

  it('guarda poucas amostras', () => {
    const medidas = receber(MEDIDAS_VAZIAS, 0, Array.from({ length: 50 }, () => 30));
    expect(medidas.pisos.length).toBeLessThanOrEqual(20);
  });

  it('descarta idas e voltas absurdas e amostras inválidas', () => {
    let medidas = receber(MEDIDAS_VAZIAS, 0, [0]);
    medidas = anotarIdaEVolta(medidas, -5);
    medidas = anotarIdaEVolta(medidas, 9_000);
    medidas = anotarIdaEVolta(medidas, Number.NaN);
    expect(medidas.idasEVoltas).toEqual([]);
    expect(anotarEstado(medidas, Number.NaN, 1)).toBe(medidas);
  });

  it('descarta amostras de antes de o relógio do celular voltar para trás', () => {
    let medidas = receber(MEDIDAS_VAZIAS, 0, [20, 20], 1_000_000);
    medidas = receber(medidas, 3_600_000, [20], 1_000_000 - 3_600_000);
    expect(medidas.pisos).toHaveLength(1);
    expect(calcularAjuste(medidas)).toBe(3_600_000 - 20);
  });
});
