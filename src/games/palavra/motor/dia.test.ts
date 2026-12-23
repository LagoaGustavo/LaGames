import { describe, expect, it } from 'vitest';
import { dataLocal } from '../../../core/data';
import { dataValida, diasEntre, posicaoDoDia, somarDias } from './dia';

describe('dataValida', () => {
  it('só data que existe, no formato AAAA-MM-DD', () => {
    for (const boa of ['2026-12-22', '2028-02-29', '2027-01-01']) expect(dataValida(boa)).toBe(true);
    for (const ruim of ['2027-02-29', '2026-13-01', '2026-00-10', '2026-1-5', '22/12/2026', '2026-12-22 ', '', null, undefined, 7]) expect(dataValida(ruim)).toBe(false);
  });
});

describe('diasEntre e somarDias', () => {
  it('conta dias, para a frente e para trás', () => {
    expect(diasEntre('2026-12-22', '2026-12-22')).toBe(0);
    expect(diasEntre('2026-12-22', '2026-12-23')).toBe(1);
    expect(diasEntre('2026-12-22', '2026-12-20')).toBe(-2);
    expect(somarDias('2026-12-22', -1)).toBe('2026-12-21');
  });

  it('virada de mês, de ano e ano bissexto', () => {
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
    expect(somarDias('2027-01-01', -1)).toBe('2026-12-31');
    expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2);
    expect(diasEntre('2027-02-28', '2027-03-01')).toBe(1);
    expect(diasEntre('2026-12-22', '2027-12-22')).toBe(365);
    expect(diasEntre('2027-12-22', '2028-12-22')).toBe(366);
  });

  it('recusa data fora do formato', () => {
    expect(() => diasEntre('2026-12-22', 'ontem')).toThrow('ontem');
    expect(() => somarDias('2026-12-32', 1)).toThrow('2026-12-32');
  });
});

describe('posicaoDoDia', () => {
  it('anda uma casa por dia, por anos seguidos', () => {
    let data = '2026-12-22';
    for (let d = 0; d < 1500; d++) {
      expect(posicaoDoDia(data, '2026-12-22', 500)).toBe(d % 500);
      data = somarDias(data, 1);
    }
  });

  it('antes do primeiro dia, conta de trás para a frente', () => {
    expect(posicaoDoDia('2026-12-21', '2026-12-22', 500)).toBe(499);
    expect(posicaoDoDia('2025-08-09', '2026-12-22', 500)).toBe(0);
  });

  it('horário de verão: a mesma casa o dia inteiro, e a seguinte à meia-noite', () => {
    // Os dias da mudança no Brasil (4/11/2018 e 16/2/2019), em Lisboa (28/3/2027) e uma virada de ano.
    for (const [ano, mes, dia] of [[2018, 10, 4], [2019, 1, 16], [2027, 2, 28], [2026, 11, 31]]) {
      const posicoes = new Set<number>();
      for (let h = 0; h < 24; h++) for (const min of [1, 59]) posicoes.add(posicaoDoDia(dataLocal(new Date(ano, mes, dia, h, min)), '2018-01-01', 5000));
      expect(posicoes.size).toBe(1);
      expect(posicaoDoDia(dataLocal(new Date(ano, mes, dia + 1, 0, 1)), '2018-01-01', 5000)).toBe([...posicoes][0] + 1);
    }
  });
});
