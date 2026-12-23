import { describe, expect, it } from 'vitest';
import { dataLocal } from './data';

describe('dataLocal', () => {
  it('AAAA-MM-DD com zeros', () => {
    expect(dataLocal(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
    expect(dataLocal(new Date(2026, 11, 22, 9, 30))).toBe('2026-12-22');
  });

  it('às 23h59 ainda é o dia; às 00h01 já é o seguinte (data local, não UTC)', () => {
    expect(dataLocal(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(dataLocal(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
    expect(dataLocal(new Date(2028, 1, 29, 23, 59))).toBe('2028-02-29');
  });

  it('o dia inteiro dá a mesma data, mesmo quando a meia-noite não existe (horário de verão)', () => {
    const datas = new Set<string>();
    for (let h = 0; h < 24; h++) for (const min of [1, 30, 59]) datas.add(dataLocal(new Date(2018, 10, 4, h, min)));
    expect([...datas]).toEqual(['2018-11-04']);
  });
});
